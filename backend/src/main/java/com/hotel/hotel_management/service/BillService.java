package com.hotel.hotel_management.service;

import com.hotel.hotel_management.entity.Bill;
import com.hotel.hotel_management.repository.BillRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
public class BillService {

    @Autowired
    private BillRepository billRepository;

    public List<Bill> getAllBills() {
        return billRepository.findAll();
    }

    public Optional<Bill> getBillById(Long id) {
        return billRepository.findById(id);
    }

    public Optional<Bill> getBillByBookingId(Long bookingId) {
        return billRepository.findByBookingId(bookingId);
    }

    public Bill saveBill(Bill bill) {
        return billRepository.save(bill);
    }

    public Bill updateBill(Long id, Bill updatedBill) {
        return billRepository.findById(id).map(bill -> {
            bill.setAmount(updatedBill.getAmount());
            bill.setExtraCharges(updatedBill.getExtraCharges());
            bill.setTax(updatedBill.getTax());
            bill.setTotalAmount(updatedBill.getTotalAmount());
            bill.setPaymentStatus(updatedBill.getPaymentStatus());
            bill.setPaymentMethod(updatedBill.getPaymentMethod());
            return billRepository.save(bill);
        }).orElseThrow(() -> new RuntimeException("Bill not found with id " + id));
    }

    public void deleteBill(Long id) {
        billRepository.deleteById(id);
    }
}
