package models

import (
	"time"

	"github.com/google/uuid"
)

type Role string

const (
	RoleCommuter Role = "COMMUTER"
	RoleOperator Role = "OPERATOR"
	RoleAdmin    Role = "ADMIN"
)

type User struct {
	ID        uuid.UUID `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	Username  string    `gorm:"uniqueIndex;not null" json:"username"`
	Email     string    `gorm:"uniqueIndex;not null" json:"email"`
	Password  string    `gorm:"not null" json:"-"`
	Role      Role      `gorm:"type:varchar(20);default:'COMMUTER'" json:"role"`
	SaccoName string    `gorm:"type:varchar(100)" json:"saccoName,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type Route struct {
	ID          uuid.UUID `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	RouteNumber string    `gorm:"uniqueIndex;not null" json:"routeNumber"`
	Name        string    `gorm:"not null" json:"name"`
	BaseFare    float64   `gorm:"not null" json:"baseFare"`
	Stages      []Stage   `gorm:"foreignKey:RouteID" json:"stages,omitempty"`
	Vehicles    []Vehicle `gorm:"foreignKey:RouteID" json:"vehicles,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
}

type Stage struct {
	ID        uuid.UUID `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	RouteID   uuid.UUID `gorm:"type:uuid;not null;index" json:"routeId"`
	Name      string    `gorm:"not null" json:"name"`
	Latitude  float64   `gorm:"not null" json:"latitude"`
	Longitude float64   `gorm:"not null" json:"longitude"`
	Sequence  int       `gorm:"not null" json:"sequence"` // position along the route ("order" is a reserved SQL word)
}

type Vehicle struct {
	ID           uuid.UUID  `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	PlateNumber  string     `gorm:"uniqueIndex;not null" json:"plateNumber"`
	SaccoName    string     `gorm:"not null" json:"saccoName"`
	RouteID      uuid.UUID  `gorm:"type:uuid;not null;index" json:"routeId"`
	OperatorID   *uuid.UUID `gorm:"type:uuid;index" json:"operatorId,omitempty"` // who may update this vehicle
	CurrentLat   float64    `json:"currentLat"`
	CurrentLng   float64    `json:"currentLng"`
	CurrentFare  float64    `gorm:"not null" json:"currentFare"`
	IsActive     bool       `gorm:"default:true" json:"isActive"`
	LastPingedAt time.Time  `json:"lastPingedAt"`
}

type TrafficAlert struct {
	ID          uuid.UUID `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	RouteID     uuid.UUID `gorm:"type:uuid;not null;index" json:"routeId"`
	ReportedBy  uuid.UUID `gorm:"type:uuid;not null" json:"reportedBy"`
	AlertType   string    `gorm:"not null" json:"alertType"` // HEAVY_TRAFFIC, ACCIDENT, ROADBLOCK
	Description string    `json:"description"`
	Latitude    float64   `gorm:"not null" json:"latitude"`
	Longitude   float64   `gorm:"not null" json:"longitude"`
	Upvotes     int       `gorm:"default:1" json:"upvotes"`
	ExpiresAt   time.Time `gorm:"index" json:"expiresAt"`
	CreatedAt   time.Time `json:"createdAt"`
}
