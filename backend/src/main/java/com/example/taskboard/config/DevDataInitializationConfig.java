package com.example.taskboard.config;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.boot.flyway.autoconfigure.FlywayMigrationInitializer;
import org.springframework.boot.jdbc.init.DataSourceScriptDatabaseInitializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * 開発用テストデータ（db/dev/data.sql）を、必ず Flyway のマイグレーションの後に実行させる設定。
 *
 * <p>Spring Boot は、Flyway と SQL ファイルによる初期化（data.sql）のどちらを先に動かすかを保証しない。
 * data.sql が先に動くと、Flyway が tasks テーブルを作る前に INSERT しようとして失敗する。
 * そこで、data.sql を実行する部品が Flyway を実行する部品を待つように、依存関係を足す。
 * 起動の順番は Flyway → data.sql → Hibernate（validate）になる。
 *
 * <p>dev プロファイルのときだけ有効（data.sql を流すのも dev のときだけのため）。
 */
@Configuration(proxyBeanMethods = false)
@Profile("dev")
public class DevDataInitializationConfig {

    @Bean
    static BeanFactoryPostProcessor sqlInitAfterFlyway() {
        return beanFactory -> {
            String[] flywayInitializers =
                    beanFactory.getBeanNamesForType(FlywayMigrationInitializer.class, true, false);
            for (String name : beanFactory.getBeanNamesForType(
                    DataSourceScriptDatabaseInitializer.class, true, false)) {
                BeanDefinition definition = beanFactory.getBeanDefinition(name);
                Set<String> dependsOn = new LinkedHashSet<>();
                if (definition.getDependsOn() != null) {
                    dependsOn.addAll(Arrays.asList(definition.getDependsOn()));
                }
                dependsOn.addAll(Arrays.asList(flywayInitializers));
                definition.setDependsOn(dependsOn.toArray(String[]::new));
            }
        };
    }
}
