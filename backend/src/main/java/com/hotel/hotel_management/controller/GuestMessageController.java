package com.hotel.hotel_management.controller;

import com.hotel.hotel_management.entity.GuestMessage;
import com.hotel.hotel_management.service.GuestMessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/messages")
@CrossOrigin(origins = "*")
public class GuestMessageController {

    @Autowired
    private GuestMessageService service;

    // GET all messages (staff inbox)
    @GetMapping
    public List<GuestMessage> getAll() {
        return service.getAll();
    }

    // GET by status
    @GetMapping("/status/{status}")
    public List<GuestMessage> getByStatus(@PathVariable String status) {
        return service.getByStatus(status);
    }

    // GET unread count
    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", service.countUnread());
    }

    // POST — guest submits a message
    @PostMapping
    public ResponseEntity<GuestMessage> submit(@RequestBody GuestMessage msg) {
        return ResponseEntity.ok(service.submit(msg));
    }

    // PUT — mark as read
    @PutMapping("/{id}/read")
    public ResponseEntity<GuestMessage> markRead(@PathVariable Long id) {
        return ResponseEntity.ok(service.markRead(id));
    }

    // PUT — staff replies
    @PutMapping("/{id}/reply")
    public ResponseEntity<GuestMessage> reply(@PathVariable Long id,
                                               @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.reply(id, body.get("reply")));
    }

    // PUT — update status
    @PutMapping("/{id}/status")
    public ResponseEntity<GuestMessage> updateStatus(@PathVariable Long id,
                                                      @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(service.updateStatus(id, body.get("status")));
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
