package com.example.taskboard.controller;

import com.example.taskboard.entity.Task;
import com.example.taskboard.service.TaskService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * タスクの読み取り API（docs/05_api-design.md の A-06〜A-08）。
 */
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    /** A-06 すべてのタスクを取得する */
    @GetMapping
    public List<Task> findAll() {
        return taskService.findAll();
    }

    /** A-07 ID を指定してタスクを取得する（ないときは 404） */
    @GetMapping("/{id}")
    public Task findById(@PathVariable Integer id) {
        return taskService.findById(id);
    }

    /** A-08 status を指定してタスクを取得する（決まった値以外は 400） */
    @GetMapping("/status/{status}")
    public List<Task> findByStatus(@PathVariable String status) {
        return taskService.findByStatus(status);
    }
}
