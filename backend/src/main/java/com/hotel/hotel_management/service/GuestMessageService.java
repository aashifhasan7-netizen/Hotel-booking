package com.hotel.hotel_management.service;

import com.hotel.hotel_management.entity.GuestMessage;
import com.hotel.hotel_management.repository.GuestMessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class GuestMessageService {

    @Autowired
    private GuestMessageRepository repo;

    public List<GuestMessage> getAll() {
        return repo.findAllByOrderByCreatedAtDesc();
    }

    public List<GuestMessage> getByStatus(String status) {
        return repo.findByStatus(status);
    }

    public GuestMessage submit(GuestMessage msg) {
        msg.setStatus("Unread");
        msg.setCreatedAt(LocalDateTime.now());
        return repo.save(msg);
    }

    public GuestMessage markRead(Long id) {
        GuestMessage msg = repo.findById(id).orElseThrow();
        if ("Unread".equals(msg.getStatus())) msg.setStatus("Read");
        return repo.save(msg);
    }

    public GuestMessage reply(Long id, String replyText) {
        GuestMessage msg = repo.findById(id).orElseThrow();
        msg.setStaffReply(replyText);
        msg.setStatus("Resolved");
        msg.setRepliedAt(LocalDateTime.now());
        return repo.save(msg);
    }

    public GuestMessage updateStatus(Long id, String status) {
        GuestMessage msg = repo.findById(id).orElseThrow();
        msg.setStatus(status);
        return repo.save(msg);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }

    public long countUnread() {
        return repo.countByStatus("Unread");
    }
}
