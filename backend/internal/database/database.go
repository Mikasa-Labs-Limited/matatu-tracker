package database

import (
	"log"

	"github.com/mikasalabs/matatu-tracker/backend/internal/models"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func Connect(dsn string) (*gorm.DB, error) {
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		return nil, err
	}
	// Needed for gen_random_uuid() on older Postgres versions.
	db.Exec(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`)

	if err := db.AutoMigrate(
		&models.User{}, &models.Route{}, &models.Stage{},
		&models.Vehicle{}, &models.TrafficAlert{},
	); err != nil {
		return nil, err
	}
	seed(db)
	return db, nil
}

// seed adds one sample route so the API returns something on first run.
// Coordinates are approximate; replace with surveyed stage locations.
func seed(db *gorm.DB) {
	var n int64
	db.Model(&models.Route{}).Count(&n)
	if n > 0 {
		return
	}
	r := models.Route{RouteNumber: "111", Name: "CBD - Ngong", BaseFare: 80}
	if err := db.Create(&r).Error; err != nil {
		log.Println("seed route:", err)
		return
	}
	stages := []models.Stage{
		{RouteID: r.ID, Name: "Railways", Latitude: -1.2921, Longitude: 36.8219, Sequence: 1},
		{RouteID: r.ID, Name: "Adams Arcade", Latitude: -1.3009, Longitude: 36.7852, Sequence: 2},
		{RouteID: r.ID, Name: "Ngong Town", Latitude: -1.3637, Longitude: 36.6566, Sequence: 3},
	}
	db.Create(&stages)
	log.Println("seeded route 111")
}
