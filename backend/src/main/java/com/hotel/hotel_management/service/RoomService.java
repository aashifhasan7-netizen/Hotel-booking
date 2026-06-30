package com.hotel.hotel_management.service;

import com.hotel.hotel_management.entity.Room;
import com.hotel.hotel_management.repository.RoomRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
public class RoomService {

    @Autowired
    private RoomRepository roomRepository;

    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    public Optional<Room> getRoomById(Long id) {
        return roomRepository.findById(id);
    }

    public Room saveRoom(Room room) {
        return roomRepository.save(room);
    }

    public Room updateRoom(Long id, Room updatedRoom) {
        return roomRepository.findById(id).map(room -> {
            room.setRoomNumber(updatedRoom.getRoomNumber());
            room.setRoomType(updatedRoom.getRoomType());
            room.setPrice(updatedRoom.getPrice());
            room.setFloor(updatedRoom.getFloor());
            room.setStatus(updatedRoom.getStatus());
            room.setDescription(updatedRoom.getDescription());
            return roomRepository.save(room);
        }).orElseThrow(() -> new RuntimeException("Room not found with id " + id));
    }

    public void deleteRoom(Long id) {
        roomRepository.deleteById(id);
    }

    public Room toggleRoomStatus(Long id) {
        return roomRepository.findById(id).map(room -> {
            room.setStatus(room.getStatus().equals("Available") ? "Occupied" : "Available");
            return roomRepository.save(room);
        }).orElseThrow(() -> new RuntimeException("Room not found with id " + id));
    }
}
