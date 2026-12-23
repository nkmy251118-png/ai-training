package com.example.taskboard.repository;

import com.example.taskboard.entity.Task;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * tasks テーブルの読み書き。
 * findAll / findById などは JpaRepository が用意する。メソッド名から SQL が自動で作られる。
 */
public interface TaskRepository extends JpaRepository<Task, Integer> {

    /** 指定した status のタスクを、ID の小さい順に取得する */
    List<Task> findByStatusOrderByIdAsc(String status);
}
