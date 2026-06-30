package com.hotel.hotel_management.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Entity
@Table(name = "booking")
@Data
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private Room room;

    @Column(name = "check_in", nullable = false)
    private LocalDate checkIn;

    @Column(name = "check_out", nullable = false)
    private LocalDate checkOut;

    @Column(name = "total_days", nullable = false)
    private Integer totalDays;

    @Column(nullable = false)
    private String status = "Booked";

    @Column(name = "bill_id")
    private Long billId;

    public String getRoomNumber() {
        return room != null ? room.getRoomNumber() : null;
    }

    public String getRoomType() {
        return room != null ? room.getRoomType() : null;
    }

    public String getCustomerName() {
        return customer != null ? customer.getName() : null;
    }
}
