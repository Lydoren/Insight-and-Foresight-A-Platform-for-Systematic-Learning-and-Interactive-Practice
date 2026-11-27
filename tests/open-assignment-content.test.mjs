import test from 'node:test';
import assert from 'node:assert/strict';
import { openAssignments } from '../src/content/open-assignments.js';
import { courses } from '../src/content/index.js';

const task = id => openAssignments.find(assignment => assignment.id === id);
const close = (actual, expected, tolerance=1e-9) => assert.ok(
  Math.abs(actual - expected) <= tolerance, `${actual} 应接近 ${expected}`
);

test('四科任务有有效课章锚点、稳定表头和完备的教学输入', () => {
  const subjects = ['math','cs','physics','data'];
  assert.deepEqual(openAssignments.map(assignment => assignment.subject),subjects);
  assert.equal(new Set(openAssignments.map(assignment => assignment.id)).size,subjects.length);
  for (const assignment of openAssignments) {
    const course = courses.find(course => course.id === assignment.courseId);
    assert.equal(course.subject,assignment.subject);
    assert.ok(course.chapters.some(chapter => chapter.id === assignment.chapterId));
    assert.ok(assignment.intro.length >= 30);
    assert.ok(assignment.deliverable.length >= 20);
    assert.ok(assignment.prompts.length >= 3 && assignment.rubric.length >= 3);
    assert.ok(assignment.conditions.length >= 3);
    assert.equal(new Set(assignment.conditions.map(c => c.id)).size,assignment.conditions.length);
    assert.ok(assignment.metrics.length >= 2);
    const headers = assignment.fixtureColumns.map(column => column.id).sort();
    const metricIds = assignment.metrics.map(metric => metric.id).sort();
    assert.equal(new Set(headers).size,headers.length);
    assert.equal(new Set(metricIds).size,metricIds.length);
    for (const spec of assignment.metrics) {
      assert.ok(Number.isFinite(spec.tolerance) && spec.tolerance >= 0);
    }
    const outputs = new Set();
    for (const condition of assignment.conditions) {
      assert.ok(condition.rows.length > 0);
      for (const row of condition.rows) assert.deepEqual(Object.keys(row).sort(),headers);
      const calculated = assignment.reference(condition.rows);
      assert.deepEqual(Object.keys(calculated).sort(),metricIds);
      assert.ok(Object.values(calculated).every(Number.isFinite));
      outputs.add(JSON.stringify(calculated));
    }
    assert.equal(outputs.size,assignment.conditions.length);
  }
});

test('数学以复数极坐标复算三组等时长方案和稳定边界', () => {
  const assignment = task('cooling-controller');
  const radii = [];
  for (const condition of assignment.conditions) {
    const [{ step_s:h, steps, x0, y0 }] = condition.rows;
    const result = assignment.reference(condition.rows);
    const factor = Math.sqrt((1-h)**2 + 4*h*h);
    const angle = Math.atan2(2*h,1-h);
    const modulus = Math.hypot(x0,y0)*factor**steps;
    assert.equal(h*steps,4);
    close(result.spectral_radius,factor);
    close(result.final_norm,modulus);
    close(result.final_x,modulus*Math.cos(Math.atan2(y0,x0)+steps*angle));
    radii.push(result.spectral_radius);
  }
  assert.ok(radii[0]<1 && radii[2]>1);
  close(radii[1],1);
  const exactModulus = Math.sqrt(5) * Math.exp(-4);
  assert.ok(assignment.reference(assignment.conditions[0].rows).final_norm > exactModulus * 5);
  const [diagonal] = assignment.conditions[0].rows;
  const perturbed = assignment.reference([{...diagonal,a12:0,a21:0,a22:-3}]);
  close(perturbed.spectral_radius,.8);
  close(perturbed.final_x,2*.8**20);
  close(perturbed.final_norm,Math.hypot(2*.8**20,.4**20));
});

test('借用左右表按笛卡尔积独立验证重复、未匹配、零键和前导零', () => {
  const assignment = task('workshop-loans');
  const expected = [
    {joined_rows:5,unmatched_loans:1,joined_minutes:80},
    {joined_rows:7,unmatched_loans:1,joined_minutes:122},
    {joined_rows:6,unmatched_loans:2,joined_minutes:89},
  ];
  for (const [i, condition] of assignment.conditions.entries()) {
    const loans = condition.rows.filter(row => row.table === 'loans');
    const members = condition.rows.filter(row => row.table === 'members');
    const pairs = loans.flatMap(loan => {
      const joined = members.flatMap(member => loan.member_key !== null && loan.member_key === member.member_key
        ? [{loan,member}] : []);
      return joined.length ? joined : [{loan,member:null}];
    });
    assert.deepEqual(assignment.reference(condition.rows),expected[i]);
    assert.deepEqual(assignment.reference([...condition.rows].reverse()),{
      joined_rows:pairs.length,
      unmatched_loans:pairs.filter(pair=>pair.member===null).length,
      joined_minutes:pairs.reduce((total,pair)=>total+pair.loan.minutes,0),
    });
  }
});

test('电路核对频率、整周期平均有功功率及额外电阻方案', () => {
  const assignment = task('filter-sweep');
  const results = assignment.conditions.map(c => assignment.reference(c.rows));
  const expected = [
    [155.9299227103,-68.0231577558,291.7696895573],
    [416.6017659313,1.0112853064,2082.6843765253],
    [153.5750503026,68.3719237259,283.0235529055],
    [208.3252193196,.5056820372,1041.5855281097],
  ];
  for (const [i, condition] of assignment.conditions.entries()) {
    const [{ voltage_rms_v, resistance_ohm }] = condition.rows;
    const {current_ma,phase_deg,power_mw} = results[i];
    for (const [j, actual] of [current_ma,phase_deg,power_mw].entries()) close(actual,expected[i][j]);
    const voltagePeak = Math.SQRT2 * voltage_rms_v;
    const currentPeak = Math.SQRT2 * current_ma;
    const phase = phase_deg * Math.PI / 180;
    const instantaneous = Array.from({length:360},(_,angle) => {
      const t = 2*Math.PI*angle/360;
      return voltagePeak * Math.cos(t) * currentPeak * Math.cos(t-phase);
    });
    close(instantaneous.reduce((sum,x)=>sum+x,0)/360,power_mw);
    close(current_ma ** 2 * resistance_ohm / 1000,power_mw);
  }
  assert.ok(results[0].phase_deg<0 && results[2].phase_deg>0);
  for (const off of [0,2,3]) assert.ok(results[1].current_ma>results[off].current_ma);
});

test('站点评估按冻结日和拟合站排除，保留两种不同的平均口径', () => {
  const assignment = task('station-audit');
  const expected = [
    {eligible_rows:4, record_mae:10/4, site_mae:(2+4)/2},
    {eligible_rows:7, record_mae:10/7, site_mae:(1+4)/2},
    {eligible_rows:5, record_mae:18/5, site_mae:(2+4+8)/3},
  ];
  for (const [i, condition] of assignment.conditions.entries()) {
    assert.deepEqual(assignment.reference(condition.rows),expected[i]);
    // A new low-error record is still ineligible when the model has seen its site.
    const leak = {record_id:'R50',site:'A',day:15,lock_day:10,used_for_fit:0,observed_min:100,prediction_min:100};
    assert.deepEqual(assignment.reference([leak,...condition.rows]),expected[i]);
    // A previously unseen site on the lock day is also ineligible.
    assert.deepEqual(assignment.reference([{...leak,site:'Z',day:10},...condition.rows]),expected[i]);
  }
});
