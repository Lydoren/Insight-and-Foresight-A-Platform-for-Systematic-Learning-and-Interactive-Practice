// Public content entry point shared by pages, learning tools and validation.
import * as base from './base.js';
import * as physics from './physics.js';
import * as data from './data.js';

const series = [base, physics, data];

export const subjects = [...base.subjects, physics.subject, data.subject];
export const courses = series.flatMap((item) => item.courses);
export const knowledge = series.flatMap((item) => item.knowledge);
export const edges = series.flatMap((item) => item.edges);
export const questions = series.flatMap((item) => item.questions);
export const projects = series.flatMap((item) => item.projects);
