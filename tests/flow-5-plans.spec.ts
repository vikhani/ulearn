import { expect, test } from "@playwright/test";
import {
  FIXTURE_PLAYLIST_URL,
  removeAllCourses,
  seedCourse,
} from "./support/courses";
import { signIn } from "./support/session";

const GOAL_DATE = "2030-01-01";
const PLAN_DATE = "2030-06-01";

test.describe("FLOW-5: set a goal and a study plan", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ request }) => {
    await removeAllCourses(request);
  });

  test.afterAll(async ({ request }) => {
    await removeAllCourses(request);
  });

  test("sets a goal and a plan, then shows the derived status", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      // The Plan tab probes for an existing goal/plan; a 404 is the normal "none yet" answer.
      const url = message.location().url;
      const isMissingGoalOrPlan =
        (url.endsWith("/goal") || url.endsWith("/plan")) &&
        message.text().includes("404");
      if (isMissingGoalOrPlan) return;
      consoleErrors.push(message.text());
    });

    const course = await seedCourse(request, FIXTURE_PLAYLIST_URL);

    await signIn(page);
    await page.goto(`/courses/${course.id}`);
    await page.getByRole("tab", { name: "Plan" }).click();

    const goal = page.getByRole("region", { name: "Goal" });
    await goal.getByLabel("Target date").fill(GOAL_DATE);
    await goal.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByText("Goal saved")).toBeVisible();
    await expect(
      goal.getByRole("button", { name: "Save changes" }),
    ).toBeVisible();

    const plan = page.getByRole("region", { name: "Study plan" });
    await plan.getByLabel("Target date").fill(PLAN_DATE);
    await plan.getByLabel("Weekly commitment").fill("2");
    await plan.getByRole("button", { name: "Create plan" }).click();
    await expect(page.getByText("Plan created")).toBeVisible();

    await expect(plan.getByText("On track")).toBeVisible();
    await expect(plan.getByText(/lessons\/week/)).toBeVisible();
    await expect(plan.getByText("0 of 3 lessons")).toBeVisible();

    await page.reload();
    await page.getByRole("tab", { name: "Plan" }).click();
    await expect(
      page.getByRole("region", { name: "Study plan" }).getByText("On track"),
    ).toBeVisible();

    await page.getByRole("link", { name: "Plans" }).click();
    await expect(
      page.getByRole("heading", { name: course.name }),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
