
package com.transport_management.repository;

import com.transport_management.entity.DriverImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DriverImageRepository extends JpaRepository<DriverImage, Long> {

    List<DriverImage> findByDriverDriverId(Long driverId);

}
