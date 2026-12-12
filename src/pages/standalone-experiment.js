import { getStandaloneExperimentContent } from '../content/standalone-experiment-content.js';
import { experimentCourseBack, experimentRelatedLinks } from '../components/experiment-course-links.js';
import { visualSeriesReturnLink } from '../components/visual-series-return.js';
import { readResearchExperimentReturn } from '../tools/computer-visual-route.js';
import { experimentSessions, rememberExperiment } from '../core/experiment-sessions.js';
import { appendStoredExperiment } from '../core/experiment-storage.js';
import { terminalFilesDefinition, terminalFilesPage, mountTerminalFiles } from '../labs/terminal-files-ui.js';
import { studyMinutesDefinition, studyMinutesPage, mountStudyMinutes } from '../labs/study-minutes-ui.js';
import { decodeStudyMinutesConfig } from '../tools/study-minutes-trace.js';
import { nearClipDefinition, nearClipPage, mountNearClip } from '../labs/near-clipping-ui.js';
import { boundedBufferDefinition, boundedBufferPage, mountBoundedBuffer } from '../labs/bounded-buffer-ui.js';
import { depthBufferDefinition, depthBufferPage, mountDepthBuffer } from '../labs/depth-buffer-ui.js';
import { perspectiveUvDefinition, perspectiveUvPage, mountPerspectiveUv } from '../labs/perspective-uv-ui.js';
import { readPerspectiveUvReplay, uvFrameCount } from '../labs/perspective-uv.js';
import { gradientBacktrackDefinition, gradientBacktrackPage, mountGradientBacktrack } from '../labs/gradient-backtrack-ui.js';
import { gradientBacktrackReplayHref, readGradientBacktrackReplay } from '../labs/gradient-backtrack.js';
import { journalCommitDefinition, journalCommitPage, mountJournalCommit } from '../labs/journal-commit-ui.js';
import { readJournalCommitReplay } from '../labs/journal-commit.js';
import { arrayAddressDefinition, arrayAddressPage, mountArrayAddress } from '../labs/array-address-ui.js';
import { readArrayAddressReplay } from '../labs/array-address-model.js';
import { packetRouteDefinition, packetRoutePage, mountPacketRoute } from '../labs/packet-route-ui.js';
import { readPacketRouteReplay } from '../labs/packet-route.js';
import { batchSavepointDefinition, batchSavepointPage, mountBatchSavepoint } from '../labs/batch-savepoint-ui.js';
import { readBatchSavepointReplay } from '../labs/batch-savepoint.js';
import { readNearClipReplay } from '../tools/near-clipping.js';
import { readBoundedBufferReplay } from '../tools/bounded-buffer.js';
import { decodeDepthBufferConfig } from '../tools/depth-buffer.js';

const workbenches = {
  terminalFiles: {
    definition: terminalFilesDefinition, page: terminalFilesPage, mount: mountTerminalFiles,
  },
  studyMinutes: {
    definition: studyMinutesDefinition, page: studyMinutesPage, mount: mountStudyMinutes, chapterSession: true,
    readReplay(token, frame) {
      const parameters = decodeStudyMinutesConfig(token);
      if (!parameters || (frame !== undefined && !/^(0|[1-9]\d{0,2})$/u.test(frame))) return null;
      // The code workspace links back to the start. A step link resumes the selected instruction.
      return { parameters, step: frame === undefined ? 0 : Number(frame) };
    },
  },
  nearClipping: {
    definition: nearClipDefinition, page: nearClipPage, mount: mountNearClip,
    seriesLabel: '返回空间实验系列', readReplay: readNearClipReplay,
  },
  perspectiveUv: {
    definition: perspectiveUvDefinition, page: (back, related, series) => perspectiveUvPage(back+series,related),
    mount: mountPerspectiveUv, chapterSession: true, seriesLabel:'返回空间实验系列',
    readReplay(token,frame) {
      const parameters=readPerspectiveUvReplay(token);
      if (!parameters || !/^[0-3]$/u.test(frame??'') || Number(frame)>=uvFrameCount) return null;
      return { parameters,step:Number(frame) };
    },
  },
  gradientBacktrack: {
    definition:gradientBacktrackDefinition, page:gradientBacktrackPage, mount:mountGradientBacktrack, chapterSession:true,
    readReplay(token,frame) {
      const parameters=readGradientBacktrackReplay(token);
      if (!/^(0|[1-9]\d{0,2})$/u.test(frame??'') || !gradientBacktrackReplayHref(parameters,Number(frame))) return null;
      return { parameters,step:Number(frame) };
    },
  },
  journalCommit: {
    definition:journalCommitDefinition, page:(back,related,series)=>journalCommitPage(back+series,related),
    mount:mountJournalCommit, readReplay:readJournalCommitReplay, seriesLabel:'返回系统实验系列',
  },
  arrayAddress: {
    definition:arrayAddressDefinition, page:(back,related,series)=>arrayAddressPage(back+series,related),
    mount:mountArrayAddress, readReplay:readArrayAddressReplay,
  },
  packetRoute: {
    definition:packetRouteDefinition, page:(back,related,series)=>packetRoutePage(back+series,related),
    mount:mountPacketRoute, readReplay:readPacketRouteReplay,
  },
  batchSavepoint: {
    definition:batchSavepointDefinition, page:(back,related,series)=>batchSavepointPage(back+series,related),
    mount:mountBatchSavepoint, readReplay:readBatchSavepointReplay,
  },
  boundedBuffer: {
    definition: boundedBufferDefinition, page: boundedBufferPage, mount: mountBoundedBuffer,
    seriesLabel: '返回系统系列', readReplay: readBoundedBufferReplay,
  },
  depthBuffer: {
    definition: depthBufferDefinition, page: (back, related, series) => depthBufferPage(back+series, related),
    mount: mountDepthBuffer, chapterSession: true,
    readReplay(token, frame) {
      const parameters = decodeDepthBufferConfig(token);
      if (!parameters || (frame !== undefined && !/^(0|[1-9]\d{0,2})$/u.test(frame))) return null;
      return { parameters, step: frame === undefined ? Number.MAX_SAFE_INTEGER : Number(frame) };
    },
  },
};

export function prepareStandaloneExperiment(segments) {
  const [route, type, mode, value, frame, ...remaining] = segments;
  if (route !== 'experiments' || !Object.hasOwn(workbenches, type)) return null;
  const workbench = workbenches[type];
  const { chapters, origins } = getStandaloneExperimentContent(type);
  const researchReturn = readResearchExperimentReturn(segments.slice(2));
  let origin;
  let session;
  if (mode === 'from' && value && Object.hasOwn(origins, value) && (!frame || researchReturn)) {
    origin = origins[value];
  } else if (mode === 'replay' && value && !remaining.length && workbench.readReplay
    && (workbench.chapterSession || frame === undefined)) {
    session = workbench.readReplay(value, frame);
    if (!session) return null;
  } else if (mode !== undefined && !(mode === 'catalogue-back' && researchReturn)) {
    return null;
  }

  const seriesBack = type === 'terminalFiles' ? '' : visualSeriesReturnLink('#/experiments/'+type, workbench.seriesLabel);
  const back = experimentCourseBack(type, origin, Boolean(origin), researchReturn);
  const related = experimentRelatedLinks(type, chapters);
  const key = session ? type+'/replay/'+value+'/'+(frame ?? 'final')
    : workbench.chapterSession ? type+'/'+(origin?.chapterId ?? 'entry') : type;
  return {
    title: workbench.definition.label,
    html: workbench.page(back, related, seriesBack),
    mount(main) {
      return workbench.mount(main.querySelector('#simulation-host'), {
        chapterId: origin?.chapterId,
        session: session ?? experimentSessions.get(key),
        onSuspend: snapshot => rememberExperiment(key, snapshot),
        onSave: appendStoredExperiment,
      });
    },
  };
}
