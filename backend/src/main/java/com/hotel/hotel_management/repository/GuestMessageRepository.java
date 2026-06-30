package com.hotel.hotel_management.repository;

import com.hotel.hotel_management.entity.GuestMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GuestMessageRepository extends JpaRepository<GuestMessage, Long> {
    List<GuestMessage> findAllByOrderByCreatedAtDesc();
    List<GuestMessage> findByStatus(String status);
    long countByStatus(String status);
}
