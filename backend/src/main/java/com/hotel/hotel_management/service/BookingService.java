package com.hotel.hotel_management.service;

import com.hotel.hotel_management.entity.*;
import com.hotel.hotel_management.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class BookingService {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private BillRepository billRepository;

    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    public Optional<Booking> getBookingById(Long id) {
        return bookingRepository.findById(id);
    }

    @Transactional
    public Booking saveBooking(Booking booking, Double extraCharges) {
        Room room = roomRepository.findById(booking.getRoom().getId())
                .orElseThrow(() -> new RuntimeException("Room not found"));

        if (room.getStatus().equals("Occupied") && booking.getStatus().equals("Checked-In")) {
            throw new RuntimeException("Room is already occupied");
        }

        Customer customer = customerRepository.findById(booking.getCustomer().getId())
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        booking.setRoom(room);
        booking.setCustomer(customer);

        long days = ChronoUnit.DAYS.between(booking.getCheckIn(), booking.getCheckOut());
        if (days <= 0) days = 1;
        booking.setTotalDays((int) days);

        if (booking.getStatus().equals("Checked-In")) {
            room.setStatus("Occupied");
            roomRepository.save(room);
        }

        // Save booking to get ID
        Booking savedBooking = bookingRepository.save(booking);

        // Auto-generate Bill
        Double amount = room.getPrice() * days;
        Double tax = (amount + (extraCharges != null ? extraCharges : 0.0)) * 0.18;
        Double total = amount + (extraCharges != null ? extraCharges : 0.0) + tax;

        Bill bill = new Bill();
        bill.setBooking(savedBooking);
        bill.setAmount(amount);
        bill.setExtraCharges(extraCharges != null ? extraCharges : 0.0);
        bill.setTax(Math.round(tax * 100.0) / 100.0);
        bill.setTotalAmount(Math.round(total * 100.0) / 100.0);
        bill.setPaymentStatus("Pending");

        Bill savedBill = billRepository.save(bill);
        savedBooking.setBillId(savedBill.getId());

        return bookingRepository.save(savedBooking);
    }

    @Transactional
    public Booking checkIn(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        booking.setStatus("Checked-In");

        Room room = booking.getRoom();
        room.setStatus("Occupied");
        roomRepository.save(room);

        return bookingRepository.save(booking);
    }

    @Transactional
    public Booking checkOut(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        booking.setStatus("Checked-Out");

        Room room = booking.getRoom();
        room.setStatus("Available");
        roomRepository.save(room);

        return bookingRepository.save(booking);
    }

    @Transactional
    public void deleteBooking(Long id) {
        bookingRepository.findById(id).ifPresent(booking -> {
            Room room = booking.getRoom();
            if (booking.getStatus().equals("Checked-In")) {
                room.setStatus("Available");
                roomRepository.save(room);
            }
            bookingRepository.deleteById(id);
        });
    }
}
