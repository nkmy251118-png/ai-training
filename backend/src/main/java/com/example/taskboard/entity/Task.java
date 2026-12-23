package com.example.taskboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * タスク（tasks テーブルの1行）。
 * テーブルは Flyway（V3__create_tasks.sql）が作る。この Entity はその形に合わせる。
 */
@Entity
@Table(name = "tasks")
public class Task {

    /** タスクID（DB が自動で連番を付ける） */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    /** タイトル（100文字まで） */
    @Column(nullable = false, length = 100)
    private String title;

    /** 説明文（1000文字まで。なしのときは空文字） */
    @Column(nullable = false, columnDefinition = "text")
    private String description;

    /** 進み具合：todo（未着手）/ in_progress（進行中）/ done（完了） */
    @Column(nullable = false, length = 20)
    private String status;

    /** 優先度：high / medium / low。null は「なし」 */
    @Column(length = 10)
    private String priority;

    /** 期限。null は「なし」 */
    private LocalDate due;

    /** 作成日時 */
    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    /** 更新日時 */
    @Column(name = "updated_at", nullable = false, insertable = false)
    private OffsetDateTime updatedAt;

    /** JPA が使うための引数なしコンストラクタ */
    protected Task() {
    }

    public Integer getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getStatus() {
        return status;
    }

    public String getPriority() {
        return priority;
    }

    public LocalDate getDue() {
        return due;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
