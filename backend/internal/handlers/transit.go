package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/gorilla/websocket"
	"github.com/mikasalabs/matatu-tracker/backend/internal/models"
	"gorm.io/gorm"
)

func (h *Handler) ListRoutes(c *gin.Context) {
	var routes []models.Route
	if err := h.DB.Order("route_number").Find(&routes).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, routes)
}

func (h *Handler) GetRoute(c *gin.Context) {
	var r models.Route
	err := h.DB.
		Preload("Stages", func(db *gorm.DB) *gorm.DB { return db.Order("sequence") }).
		Preload("Vehicles", "is_active = ?", true).
		First(&r, "id = ?", c.Param("id")).Error
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "route not found"})
		return
	}
	c.JSON(http.StatusOK, r)
}

// PingVehicle: operator (or admin) posts the vehicle's GPS position and optional live fare.
func (h *Handler) PingVehicle(c *gin.Context) {
	var in struct {
		Lat  float64  `json:"lat" binding:"required"`
		Lng  float64  `json:"lng" binding:"required"`
		Fare *float64 `json:"fare"`
	}
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var v models.Vehicle
	if err := h.DB.First(&v, "id = ?", c.Param("id")).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "vehicle not found"})
		return
	}
	uid := c.MustGet("userID").(uuid.UUID)
	if c.MustGet("role").(models.Role) != models.RoleAdmin && (v.OperatorID == nil || *v.OperatorID != uid) {
		c.JSON(http.StatusForbidden, gin.H{"error": "not your vehicle"})
		return
	}
	fare := v.CurrentFare
	if in.Fare != nil {
		fare = *in.Fare
	}
	upd := map[string]any{"current_lat": in.Lat, "current_lng": in.Lng, "last_pinged_at": time.Now(), "is_active": true}
	if in.Fare != nil {
		upd["current_fare"] = *in.Fare
	}
	if err := h.DB.Model(&v).Updates(upd).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	msg, _ := json.Marshal(gin.H{
		"type": "vehicle_ping", "vehicleId": v.ID, "plate": v.PlateNumber,
		"lat": in.Lat, "lng": in.Lng, "fare": fare, "at": time.Now(),
	})
	h.Hub.Broadcast(v.RouteID.String(), msg)
	c.Status(http.StatusNoContent)
}

func (h *Handler) CreateAlert(c *gin.Context) {
	var in struct {
		RouteID     uuid.UUID `json:"routeId" binding:"required"`
		AlertType   string    `json:"alertType" binding:"required,oneof=HEAVY_TRAFFIC ACCIDENT ROADBLOCK"`
		Description string    `json:"description"`
		Lat         float64   `json:"lat" binding:"required"`
		Lng         float64   `json:"lng" binding:"required"`
	}
	if err := c.ShouldBindJSON(&in); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	a := models.TrafficAlert{
		RouteID: in.RouteID, ReportedBy: c.MustGet("userID").(uuid.UUID), AlertType: in.AlertType,
		Description: in.Description, Latitude: in.Lat, Longitude: in.Lng,
		ExpiresAt: time.Now().Add(45 * time.Minute),
	}
	if err := h.DB.Create(&a).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	msg, _ := json.Marshal(gin.H{"type": "traffic_alert", "alert": a})
	h.Hub.Broadcast(a.RouteID.String(), msg)
	c.JSON(http.StatusCreated, a)
}

func (h *Handler) ListAlerts(c *gin.Context) {
	var alerts []models.TrafficAlert
	h.DB.Where("route_id = ? AND expires_at > ?", c.Param("id"), time.Now()).
		Order("created_at desc").Find(&alerts)
	c.JSON(http.StatusOK, alerts)
}

func (h *Handler) UpvoteAlert(c *gin.Context) {
	res := h.DB.Model(&models.TrafficAlert{}).
		Where("id = ? AND expires_at > ?", c.Param("id"), time.Now()).
		Update("upvotes", gorm.Expr("upvotes + 1"))
	if res.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "alert not found or expired"})
		return
	}
	c.Status(http.StatusNoContent)
}

var upgrader = websocket.Upgrader{
	ReadBufferSize: 1024, WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool { return true }, // tighten to FRONTEND_ORIGIN in production
}

// WatchRoute: GET /ws/routes/:id  — read-only live feed for one route.
func (h *Handler) WatchRoute(c *gin.Context) {
	routeID := c.Param("id")
	if _, err := uuid.Parse(routeID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "bad route id"})
		return
	}
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	cl := &Client{conn: conn, send: make(chan []byte, 32)}
	h.Hub.Join(routeID, cl)
	go cl.writePump()
	cl.readPump(func() {
		h.Hub.Leave(routeID, cl)
		close(cl.send)
	})
}

// ListMyVehicles: vehicles the signed-in operator may update (admins see all).
func (h *Handler) ListMyVehicles(c *gin.Context) {
	q := h.DB.Order("plate_number")
	if c.MustGet("role").(models.Role) != models.RoleAdmin {
		q = q.Where("operator_id = ?", c.MustGet("userID").(uuid.UUID))
	}
	var vs []models.Vehicle
	if err := q.Find(&vs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "db error"})
		return
	}
	c.JSON(http.StatusOK, vs)
}
