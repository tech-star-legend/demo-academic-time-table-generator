package com.academic.timetable.service;

import java.util.OptionalInt;

/**
 * Calculates the next Day Order in an institution's repeating cycle.
 *
 * Calendar holidays do not consume a Day Order. The caller should invoke
 * this for each calendar date, passing workingDay=false for holidays and
 * carrying the last assigned order forward unchanged.
 */
public final class DayOrderSequenceCalculator {

    private DayOrderSequenceCalculator() {
    }

    public static OptionalInt assignForDate(Integer previousWorkingDayOrder,
                                             int cycleLength,
                                             boolean workingDay) {
        if (cycleLength < 1 || cycleLength > 31) {
            throw new IllegalArgumentException("Cycle length must be between 1 and 31.");
        }

        if (!workingDay) {
            return OptionalInt.empty();
        }

        if (previousWorkingDayOrder == null) {
            return OptionalInt.of(1);
        }

        if (previousWorkingDayOrder < 1 || previousWorkingDayOrder > cycleLength) {
            throw new IllegalArgumentException("Previous Day Order is outside the configured cycle.");
        }

        return OptionalInt.of((previousWorkingDayOrder % cycleLength) + 1);
    }
}
