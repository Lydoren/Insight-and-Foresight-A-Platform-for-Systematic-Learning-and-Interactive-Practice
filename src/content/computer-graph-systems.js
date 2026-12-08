import { computerGraphCourses } from './computer-roadmap.js';
import { learningSystems } from './course-system.js';

const graphCourseIds = new Set(computerGraphCourses.map(course => course.id));
const hardwareCourseIds = learningSystems.physics.stages.flatMap(stage => stage.courseIds)
  .filter(id => graphCourseIds.has(id));

const hardware = {
  title: '从测量标定到电路与信号',
  description: '先核对单位、读数和标定，再学习电路响应与长线信号的传播和反射。',
  stages: [
    {
      id: 'measurement',
      title: '测量与标定',
      description: '用单位、分辨力、重复读数和两点标定核对传感器记录。',
      courseIds: hardwareCourseIds.filter(id => id === 'physics-measurement'),
    },
    {
      id: 'circuits-and-signals',
      title: '电路与信号',
      description: '从直流电路走向交流响应，在传输线上定位信号延迟和回波。',
      courseIds: hardwareCourseIds.filter(id => id !== 'physics-measurement'),
    },
  ],
};

export const computerGraphSystems = Object.fromEntries(Object.entries(learningSystems).map(([id, system]) => {
  const graphSystem = id === 'physics' ? hardware : system;
  const stages = graphSystem.stages.map(stage => ({
    ...stage,
    courseIds: stage.courseIds.filter(courseId => graphCourseIds.has(courseId)),
  })).filter(stage => stage.courseIds.length > 0);
  return [id, { ...graphSystem, stages }];
}));
