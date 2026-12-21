package com.academic.timetable.service;

import org.junit.jupiter.api.Test;

import java.util.OptionalInt;

import static org.junit.jupiter.api.Assertions.*;

class DayOrderSequenceCalculatorTest {

    @Test
    void firstWorkingDateStartsAtDayOrderOne() {
        assertEquals(OptionalInt.of(1),
            DayOrderSequenceCalculator.assignForDate(null, 6, true));
    }

    @Test
    void holidayDoesNotAdvanceTheSequence() {
        assertEquals(OptionalInt.empty(),
            DayOrderSequenceCalculator.assignForDate(5, 6, false));
        assertEquals(OptionalInt.of(6),
            DayOrderSequenceCalculator.assignForDate(5, 6, true));
    }

    @Test
    void consecutiveHolidaysKeepTheSamePendingDayOrder() {
        Integer lastAssigned = 5;
        OptionalInt saturday = DayOrderSequenceCalculator.assignForDate(lastAssigned, 6, false);
        OptionalInt sunday = DayOrderSequenceCalculator.assignForDate(lastAssigned, 6, false);
        OptionalInt monday = DayOrderSequenceCalculator.assignForDate(lastAssigned, 6, true);

        assertTrue(saturday.isEmpty());
        assertTrue(sunday.isEmpty());
        assertEquals(OptionalInt.of(6), monday);
    }

    @Test
    void sequenceWrapsFromSixToOne() {
        assertEquals(OptionalInt.of(1),
            DayOrderSequenceCalculator.assignForDate(6, 6, true));
    }

    @Test
    void rejectsInvalidCycleAndPreviousOrder() {
        assertThrows(IllegalArgumentException.class,
            () -> DayOrderSequenceCalculator.assignForDate(null, 0, true));
        assertThrows(IllegalArgumentException.class,
            () -> DayOrderSequenceCalculator.assignForDate(7, 6, true));
    }
}
