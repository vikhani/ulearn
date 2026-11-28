package com.ulearn.plans.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.ulearn.plans.api.PlanStatus;
import com.ulearn.plans.api.PlanStatusView;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class PlanStatusCalculatorTest {

  private static final LocalDate TODAY = LocalDate.of(2026, 1, 15);

  @Test
  void reportsBehindScheduleWithShortfall() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.plusDays(14), TODAY, 0, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.BEHIND);
    assertThat(status.expectedLessons()).isEqualTo(1.0);
    assertThat(status.shortfallLessons()).isEqualTo(1);
    assertThat(status.requiredPacePerWeek()).isEqualTo(1.5);
    assertThat(status.daysRemaining()).isEqualTo(14);
  }

  @Test
  void reportsOnTrackWhenActualMeetsExpected() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.plusDays(14), TODAY, 1, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.ON_TRACK);
    assertThat(status.shortfallLessons()).isZero();
  }

  @Test
  void reportsAheadWhenActualExceedsExpected() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.plusDays(14), TODAY, 2, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.AHEAD);
  }

  @Test
  void reportsCompletedAndNoPaceWhenAllLessonsDone() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.plusDays(14), TODAY, 3, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.COMPLETED);
    assertThat(status.requiredPacePerWeek()).isZero();
    assertThat(status.shortfallLessons()).isZero();
  }

  @Test
  void expectsNothingOnTheStartDay() {
    PlanStatusView status = PlanStatusCalculator.compute(TODAY, TODAY.plusDays(7), TODAY, 0, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.ON_TRACK);
    assertThat(status.expectedLessons()).isZero();
    assertThat(status.requiredPacePerWeek()).isEqualTo(3.0);
  }

  @Test
  void reportsFullShortfallOnceTheTargetHasPassed() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.minusDays(1), TODAY, 0, 3);

    assertThat(status.status()).isEqualTo(PlanStatus.BEHIND);
    assertThat(status.shortfallLessons()).isEqualTo(3);
    assertThat(status.daysRemaining()).isEqualTo(-1);
  }

  @Test
  void treatsAnEmptyCourseAsOnTrack() {
    PlanStatusView status =
        PlanStatusCalculator.compute(TODAY.minusDays(7), TODAY.plusDays(14), TODAY, 0, 0);

    assertThat(status.status()).isEqualTo(PlanStatus.ON_TRACK);
    assertThat(status.expectedLessons()).isZero();
  }
}
