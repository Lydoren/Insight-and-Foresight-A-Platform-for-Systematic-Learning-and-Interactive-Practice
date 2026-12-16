import { computerCurriculumCourseIds } from './computer-roadmap.js';
import { courseAssignments } from './course-assignments.js';

// A linked worksheet can live outside the catalogue. The runtime keeps only its assigned chapter.
export const lessonEntryCourseIds = [...new Set([
  ...computerCurriculumCourseIds,
  ...courseAssignments.flatMap(assignment => assignment.steps.map(step => step.courseId)),
])];
export const lessonStyleOrder = [];
