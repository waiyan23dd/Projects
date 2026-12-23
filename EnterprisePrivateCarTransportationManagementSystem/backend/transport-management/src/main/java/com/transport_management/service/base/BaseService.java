package com.transport_management.service.base;

import com.transport_management.entity.base.BaseEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

public abstract class BaseService<T extends BaseEntity> {

    protected final JpaRepository<T, Long> repository;

    protected BaseService(JpaRepository<T, Long> repository) {
        this.repository = repository;
    }

    public List<T> findAll() {
        return repository.findAll()
                .stream()
                .filter(entity -> entity.getDeletedAt() == null)
                .toList();
    }

    public T findById(Long id) {
        T entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Record not found"
                ));

        if (entity.getDeletedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Record not found"
            );
        }

        return entity;
    }

    public T save(T entity) {
        return repository.save(entity);
    }

    public void softDelete(Long id) {
        T entity = findById(id);

        entity.setDeletedAt(LocalDateTime.now());

        repository.save(entity);
    }

    public T restore(Long id) {
        T entity = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Record not found"
                ));

        entity.setDeletedAt(null);

        return repository.save(entity);
    }
}