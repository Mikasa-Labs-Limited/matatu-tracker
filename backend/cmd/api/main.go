package main

import (
	"log"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/mikasalabs/matatu-tracker/backend/internal/database"
	"github.com/mikasalabs/matatu-tracker/backend/internal/handlers"
	"github.com/mikasalabs/matatu-tracker/backend/internal/models"
)

func env(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func main() {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		log.Fatal("JWT_SECRET is required")
	}
	db, err := database.Connect(env("DATABASE_URL",
		"host=localhost user=postgres password=postgres dbname=matatu port=5432 sslmode=disable"))
	if err != nil {
		log.Fatal(err)
	}

	h := handlers.New(db, handlers.NewHub(), secret)
	r := gin.Default()
	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{env("FRONTEND_ORIGIN", "http://localhost:3000")},
		AllowMethods: []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Authorization", "Content-Type"},
	}))

	api := r.Group("/api")
	api.POST("/auth/register", h.Register)
	api.POST("/auth/login", h.Login)
	api.GET("/routes", h.ListRoutes)
	api.GET("/routes/:id", h.GetRoute)
	api.GET("/routes/:id/alerts", h.ListAlerts)

	authed := api.Group("", h.AuthRequired())
	authed.POST("/alerts", h.CreateAlert)
	authed.POST("/alerts/:id/upvote", h.UpvoteAlert)
	authed.GET("/vehicles/mine", handlers.RequireRole(models.RoleOperator, models.RoleAdmin), h.ListMyVehicles)
	authed.POST("/vehicles/:id/ping", handlers.RequireRole(models.RoleOperator, models.RoleAdmin), h.PingVehicle)

	r.GET("/ws/routes/:id", h.WatchRoute)

	log.Fatal(r.Run(":" + env("PORT", "8080")))
}
