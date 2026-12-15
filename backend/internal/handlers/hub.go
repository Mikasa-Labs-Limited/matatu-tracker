package handlers

import (
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// Hub groups WebSocket clients by route so a ping on route 111
// is only broadcast to clients watching route 111.
type Hub struct {
	mu    sync.RWMutex
	rooms map[string]map[*Client]struct{}
}

type Client struct {
	conn *websocket.Conn
	send chan []byte
}

func NewHub() *Hub { return &Hub{rooms: make(map[string]map[*Client]struct{})} }

func (h *Hub) Join(routeID string, c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.rooms[routeID] == nil {
		h.rooms[routeID] = make(map[*Client]struct{})
	}
	h.rooms[routeID][c] = struct{}{}
}

func (h *Hub) Leave(routeID string, c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if room := h.rooms[routeID]; room != nil {
		delete(room, c)
		if len(room) == 0 {
			delete(h.rooms, routeID)
		}
	}
}

func (h *Hub) Broadcast(routeID string, msg []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.rooms[routeID] {
		select {
		case c.send <- msg:
		default: // slow client: drop this update rather than block the hub
		}
	}
}

func (c *Client) writePump() {
	ticker := time.NewTicker(30 * time.Second)
	defer func() { ticker.Stop(); c.conn.Close() }()
	for {
		select {
		case msg, ok := <-c.send:
			if !ok {
				return
			}
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				return
			}
		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

func (c *Client) readPump(onClose func()) {
	defer onClose()
	c.conn.SetReadDeadline(time.Now().Add(70 * time.Second))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(70 * time.Second))
		return nil
	})
	for {
		if _, _, err := c.conn.ReadMessage(); err != nil {
			return
		}
	}
}
