package com.academic.timetable;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        // Keep automated tests isolated from the developer's local academic database.
        "spring.datasource.url=jdbc:sqlite:./target/timetable-test.db"
})
class TimetableBackendApplicationTests {

    @Test
    void contextLoads() {
    }

}
