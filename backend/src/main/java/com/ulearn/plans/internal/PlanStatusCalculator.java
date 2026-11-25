package com.ulearn.plans.internal;

import com.ulearn.plans.api.PlanStatus;
import com.ulearn.plans.api.PlanStatusView;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Derives a Study Plan's status from its schedule and the Course's current progress. Expected
 * completion is the fraction of the plan's window that has elapsed applied to the Course's total
 * Lessons; the actual completion is compared against it to report on track / ahead / behind (with
 * the shortfall) or completed. The calculation is pure so it can be reasoned about and tested with
 * fixed dates.
 */
final class PlanStatusCalculator {

  private static final double EPSILON = 1e-9;

  private PlanStatusCalculator() {}

  static PlanStatusView compute(
      LocalDate startDate,
      LocalDate targetDate,
      LocalDate today,
      int completedLessons,
      int totalLessons) {
    long totalDays = ChronoUnit.DAYS.between(startDate, targetDate);
    long elapsedDays = clamp(ChronoUnit.DAYS.between(startDate, today), 0, Math.max(totalDays, 0));
    long daysRemaining = ChronoUnit.DAYS.between(today, targetDate);

    double elapsedFraction = totalDays <= 0 ? 1.0 : (double) elapsedDays / totalDays;
    double expectedLessons = round2(elapsedFraction * totalLessons);

    int remainingLessons = Math.max(totalLessons - completedLessons, 0);
    double weeksRemaining = Math.max(daysRemaining, 0) / 7.0;
    double requiredPacePerWeek =
        remainingLessons == 0
            ? 0
            : (weeksRemaining <= 0 ? remainingLessons : remainingLessons / weeksRemaining);

    if (totalLessons > 0 && completedLessons >= totalLessons) {
      return new PlanStatusView(
          PlanStatus.COMPLETED,
          requiredPacePerWeek,
          expectedLessons,
          completedLessons,
          totalLessons,
          0,
          daysRemaining);
    }

    if (completedLessons + EPSILON >= expectedLessons) {
      PlanStatus status =
          completedLessons > expectedLessons + EPSILON ? PlanStatus.AHEAD : PlanStatus.ON_TRACK;
      return new PlanStatusView(
          status,
          requiredPacePerWeek,
          expectedLessons,
          completedLessons,
          totalLessons,
          0,
          daysRemaining);
    }

    int shortfall = (int) Math.ceil(expectedLessons - completedLessons);
    return new PlanStatusView(
        PlanStatus.BEHIND,
        requiredPacePerWeek,
        expectedLessons,
        completedLessons,
        totalLessons,
        shortfall,
        daysRemaining);
  }

  private static long clamp(long value, long min, long max) {
    return Math.max(min, Math.min(max, value));
  }

  private static double round2(double value) {
    return Math.round(value * 100.0) / 100.0;
  }
}
