package com.example.taskboard.service;

import com.example.taskboard.entity.Task;
import com.example.taskboard.repository.TaskRepository;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * タスクの読み取りの処理。
 */
@Service
@Transactional(readOnly = true)
public class TaskService {

    /** status に使える値 */
    private static final Set<String> STATUSES = Set.of("todo", "in_progress", "done");

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    /** すべてのタスクを、ID の小さい順に取得する */
    public List<Task> findAll() {
        return taskRepository.findAll(Sort.by("id"));
    }

    /** ID を指定してタスクを1件取得する。見つからないときは 404 */
    public Task findById(Integer id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "タスクが見つかりません（id=" + id + "）"));
    }

    /** status を指定してタスクを取得する。決まった値以外は 400 */
    public List<Task> findByStatus(String status) {
        if (!STATUSES.contains(status)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "status は todo / in_progress / done のいずれかを指定してください");
        }
        return taskRepository.findByStatusOrderByIdAsc(status);
    }
}
