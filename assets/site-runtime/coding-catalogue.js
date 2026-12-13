var Le=Symbol.for("shiji.learning-origins"),Ne=globalThis[Le]??=new Map;function G(e){let t=Ne.get(e);return t?{...t}:null}var Pe=[".km-scroll",".kp-viewport",".kg-viewport",".outline",".lesson-chapter-links",".exp-directory",".exp-search-results",".main-nav",".pv-directory",".pw-directory",".pw-chapters",".pw-test-nav > div",".pw-stages",".kg-view-switch",".review-directory nav",".study-outline nav"],Ae=Symbol.for("shiji.page-history"),j=globalThis[Ae]??=new Map;var ze=null,W=["subject","level","search","globalSearch","searchType","searchPageNumber","searchPageQuery","graphSearch","computerGraphQuery","computerGraphPage","computerGraphModule","computerGraphSelection","computerGraphFacet","computerGraphActivity","graphSubject","graphCourse","graphRelation","graphZoom","graphNode","graphMode","graphAll","graphTreeOpen","matrixFrom","matrixTo","panoramaCourse","panoramaZoom","lab","experimentSearch","practiceSubject","practiceMode","practiceCourse","practiceStatus","practiceFilterIds","practiceSearch","practiceConcept","practiceStage","practiceChapter","practiceTest","practiceAttempts","question","choice","checked","hints","reviewIds","projectSubject","projectStatus","transferSubject","transferFilter","seriesStages","noteTab","accountPlanStatus","accountPlanWhen","accountPlanSort","accountNotesQuery","accountNotesCourse","reviewSubject","reviewScope","reviewKey","reviewRevealed"];function Oe(e){if(!e||e===document.body||e.id==="main")return null;if(e.id)return"#"+CSS.escape(e.id);let t=e.matches?.('a[href^="#/"]')&&e.getAttribute("href");if(t){let n='a[href="'+CSS.escape(t)+'"]';return e.closest("#main")?"#main "+n:e.closest(".site-compact-nav")?"#header .site-compact-nav "+n:e.closest(".main-nav")?"#header .main-nav "+n:e.closest("#header")?"#header .site-navigation > "+n:null}return e.dataset.action?["action","value","key","id","subject","from","to"].filter(n=>e.dataset[n]!==void 0).map(n=>"[data-"+n+'="'+CSS.escape(e.dataset[n])+'"]').join(""):null}function Z(e,t){if(e.dataset.treeKey!==void 0)return null;if(e.id)return"id:"+e.id;let n=e.querySelector("summary")?.textContent||"",r=[],s=e;for(;s&&s.id!=="main";){let o=s.parentElement?[...s.parentElement.children].filter(i=>i.tagName===s.tagName):[];r.unshift([s.tagName||"details",o.length?o.indexOf(s):t]),s=s.parentElement}let a=[...e.parentElement?.querySelectorAll?.("a[href]")||[]].slice(0,4).map(o=>o.getAttribute("href"));return JSON.stringify([r,n,a])}function Ie(){let e=document.activeElement,t=[...document.querySelectorAll("#main details")].flatMap((n,r)=>{let s=Z(n,r);return s?[{key:s,open:n.open}]:[]});return{y:window.scrollY,focus:Oe(e),start:e?.selectionStart,end:e?.selectionEnd,lessonLocation:document.querySelector('[data-lesson-jump][aria-current="location"]')?.dataset.lessonJump,scrolls:Pe.flatMap(n=>[...document.querySelectorAll(n)].map((r,s)=>({selector:n,index:s,x:r.scrollLeft,y:r.scrollTop}))),detailsState:t,openDetails:t.filter(n=>n.open).map(n=>n.key)}}function X(e,{focus:t=!0}={}){if(!e)return;Te();let n=new Map((e.detailsState||[]).map(r=>[r.key,r.open]));if(document.querySelectorAll("#main details").forEach((r,s)=>{let a=Z(r,s);a&&(n.has(a)?r.open=n.get(a):e.openDetails?.includes(a)&&(r.open=!0))}),e.lessonLocation&&Ee(e.lessonLocation),e.scrolls.forEach(({selector:r,index:s,x:a,y:o})=>{let i=document.querySelectorAll(r)[s];i&&(i.scrollLeft=a,i.scrollTop=o)}),window.scrollTo({top:e.y,behavior:"instant"}),t&&e.focus){let r=document.querySelector(e.focus);if(r?.focus({preventScroll:!0}),typeof e.start=="number")try{r?.setSelectionRange(e.start,e.end)}catch{}}}function Ee(e){document.querySelectorAll("[data-lesson-jump]").forEach(t=>{t.dataset.lessonJump===e?t.setAttribute("aria-current","location"):t.removeAttribute("aria-current")})}function Te(){ze?.cancel()}function Y(e,t){j.delete(e),j.set(e,{page:Ie(),view:Object.fromEntries(W.filter(n=>Object.hasOwn(t,n)).map(n=>[n,structuredClone(t[n])]))}),j.size>60&&j.delete(j.keys().next().value)}function ee(e,t){let n=j.get(e);if(n){for(let r of W)Object.hasOwn(n.view,r)||delete t[r];return Object.assign(t,structuredClone(n.view)),structuredClone(n.page)}}var Fe=Symbol.for("shiji.learning-view"),I=globalThis[Fe]??={subject:"all",level:"all",search:"",graphSearch:"",graphSubject:"all",graphZoom:1,graphNode:null,lab:"vector",practiceSubject:"math",practiceMode:"all",question:0,choice:null,checked:!1,hints:0,projectSubject:"all",projectLevel:"all",noteTab:!1};var b=[{id:"study-minutes",title:"统计今天的学习用时",starters:{javascript:`function solve(input) {
  const { minutes } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    minutes = input["minutes"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static long solve(
        long[] minutes,
        long bound
    ) {
        // 逐项累计用时。bound 为 0。
        return 0;
    }
}
`,c:`#include <stdint.h>

int64_t solve(
    const int64_t *minutes,
    int length,
    int64_t bound
) {
    // 逐项累计用时。bound 为 0。
    return 0;
}
`,cpp:`#include <cstdint>
#include <vector>

std::int64_t solve(
    const std::vector<std::int64_t>& minutes,
    std::int64_t bound
) {
    // 逐项累计用时。bound 为 0。
    return 0;
}
`}},{id:"filtered-study-minutes",title:"只累计达到门槛的学习用时",starters:{javascript:`function solve(input) {
  const { minutes, minMinutes } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    minutes, min_minutes = input["minutes"], input["minMinutes"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static long solve(
        long[] minutes,
        long minMinutes
    ) {
        // 只累计大于或等于 minMinutes 的学习用时。
        return 0;
    }
}
`,c:`#include <stdint.h>

int64_t solve(
    const int64_t *minutes,
    int length,
    int64_t minMinutes
) {
    // 只累计大于或等于 minMinutes 的学习用时。
    return 0;
}
`,cpp:`#include <cstdint>
#include <vector>

std::int64_t solve(
    const std::vector<std::int64_t>& minutes,
    std::int64_t minMinutes
) {
    // 只累计大于或等于 minMinutes 的学习用时。
    return 0;
}
`}},{id:"valid-study-records",title:"为学习报告筛选有效记录",starters:{javascript:`function solve(input) {
  const { records, minMinutes } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    records, min_minutes = input["records"], input["minMinutes"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"utf8-byte-budget",title:"核算文本文件的 UTF-8 字节数",starters:{javascript:`function solve(input) {
  const { text } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    text = input["text"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"first-sensor-reading",title:"定位第一条相同的传感器读数",starters:{javascript:`function solve(input) {
  const { readings, target } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    readings, target = input["readings"], input["target"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static long solve(
        long[] readings,
        long target
    ) {
        // 找到第一条等于 target 的读数，返回从 0 开始的下标。
        return -1;
    }
}
`,c:`#include <stdint.h>

int64_t solve(
    const int64_t *readings,
    int length,
    int64_t target
) {
    // 找到第一条等于 target 的读数，返回从 0 开始的下标。
    return -1;
}
`,cpp:`#include <cstdint>
#include <vector>

std::int64_t solve(
    const std::vector<std::int64_t>& readings,
    std::int64_t target
) {
    // 找到第一条等于 target 的读数，返回从 0 开始的下标。
    return -1;
}
`}},{id:"array-byte-address",title:"按下标定位记录的首字节",starters:{javascript:`function solve(input) {
  const { base, width, length, indices } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    base, width, length, indices = input["base"], input["width"], input["length"], input["indices"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long base = input.get("base").asLong();
        long width = input.get("width").asLong();
        long length = input.get("length").asLong();
        Json indices = input.get("indices");

        // 按下标顺序追加地址。越界时追加 JSON null 并继续。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t base = json_integer(json_get(input, "base"));
    int64_t width = json_integer(json_get(input, "width"));
    int64_t length = json_integer(json_get(input, "length"));
    const Json *indices = json_get(input, "indices");

    // 按下标顺序追加地址。越界时追加 JSON null 并继续。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t base = json_integer(json_get(input, "base"));
    int64_t width = json_integer(json_get(input, "width"));
    int64_t length = json_integer(json_get(input, "length"));
    const Json *indices = json_get(input, "indices");

    // 按下标顺序追加地址。越界时追加 JSON null 并继续。
    return json_array();
}
`}},{id:"stable-work-order",title:"按优先级稳定整理工单",starters:{javascript:`function solve(input) {
  const { orders } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    orders = input["orders"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json orders = input.get("orders");

        // 比较 priority，相同优先级保留到达顺序。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *orders = json_get(input, "orders");

    // 比较 priority，相同优先级保留到达顺序。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *orders = json_get(input, "orders");

    // 比较 priority，相同优先级保留到达顺序。
    return json_array();
}
`}},{id:"campus-route-costs",title:"比较校园小车的两种选路指标",starters:{javascript:`function solve(input) {
  const { edges } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    edges = input["edges"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json edges = input.get("edges");

        // 分别求出最少道路条数和最低成本。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");

    // 分别求出最少道路条数和最低成本。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");

    // 分别求出最少道路条数和最低成本。
    return json_object();
}
`}},{id:"astar-reopen",title:"重开结点会改变 A* 的路线代价吗？",starters:{javascript:`function solve(input) {
  const { network, estimate } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    network, estimate = input["network"], input["estimate"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        String network = input.get("network").asString();
        long estimate = input.get("estimate").asLong();

        // 分别运行两种 A* 策略，返回 lockedCost、reopenCost 和 reopens。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *network = json_string(json_get(input, "network"));
    int64_t estimate = json_integer(json_get(input, "estimate"));

    // 分别运行两种 A* 策略，返回 lockedCost、reopenCost 和 reopens。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *network = json_string(json_get(input, "network"));
    int64_t estimate = json_integer(json_get(input, "estimate"));

    // 分别运行两种 A* 策略，返回 lockedCost、reopenCost 和 reopens。
    return json_object();
}
`}},{id:"service-queue",title:"模拟打印任务排队",starters:{javascript:`function solve(input) {
  const { commands } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    commands = input["commands"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json commands = input.get("commands");

        // 按顺序处理到达和领取，保留 served 与 waiting。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *commands = json_get(input, "commands");

    // 按顺序处理到达和领取，保留 served 与 waiting。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *commands = json_get(input, "commands");

    // 按顺序处理到达和领取，保留 served 与 waiting。
    return json_object();
}
`}},{id:"graph-route-bfs",title:"为巡检小车找最少经过路段的路线",starters:{javascript:`function solve(input) {
  const { edges, start, target } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    edges, start, target = input["edges"], input["start"], input["target"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json edges = input.get("edges");
        String start = input.get("start").asString();
        String target = input.get("target").asString();

        // 在入队时记下父节点，在出队时记录访问顺序。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");
    const char *start = json_string(json_get(input, "start"));
    const char *target = json_string(json_get(input, "target"));

    // 在入队时记下父节点，在出队时记录访问顺序。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");
    const char *start = json_string(json_get(input, "start"));
    const char *target = json_string(json_get(input, "target"));

    // 在入队时记下父节点，在出队时记录访问顺序。
    return json_object();
}
`}},{id:"graph-route-traversal",title:"比较两种图搜索的检查顺序和路线",starters:{javascript:`function solve(input) {
  const { edges, start, target } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    edges, start, target = input["edges"], input["start"], input["target"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json edges = input.get("edges");
        String start = input.get("start").asString();
        String target = input.get("target").asString();

        // 分别返回 BFS 与 DFS 的访问顺序和路线。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");
    const char *start = json_string(json_get(input, "start"));
    const char *target = json_string(json_get(input, "target"));

    // 分别返回 BFS 与 DFS 的访问顺序和路线。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *edges = json_get(input, "edges");
    const char *start = json_string(json_get(input, "start"));
    const char *target = json_string(json_get(input, "target"));

    // 分别返回 BFS 与 DFS 的访问顺序和路线。
    return json_object();
}
`}},{id:"project-dependency-order",title:"安排项目任务顺序",starters:{javascript:`function solve(input) {
  const { count, edges } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    count, edges = input["count"], input["edges"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long count = input.get("count").asLong();
        Json edges = input.get("edges");

        // 先按入度选择任务，再从剩余任务找闭合依赖链。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t count = json_integer(json_get(input, "count"));
    const Json *edges = json_get(input, "edges");

    // 先按入度选择任务，再从剩余任务找闭合依赖链。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t count = json_integer(json_get(input, "count"));
    const Json *edges = json_get(input, "edges");

    // 先按入度选择任务，再从剩余任务找闭合依赖链。
    return json_object();
}
`}},{id:"stable-dispatch-queue",title:"按优先级领取实验室任务",starters:{javascript:`function solve(input) {
  const { operations } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    operations = input["operations"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json operations = input.get("operations");

        // 按优先级与到达顺序选择任务，空队列领取返回 null。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *operations = json_get(input, "operations");

    // 按优先级与到达顺序选择任务，空队列领取返回 null。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *operations = json_get(input, "operations");

    // 按优先级与到达顺序选择任务，空队列领取返回 null。
    return json_array();
}
`}},{id:"parcel-hash-index",title:"实现快递柜取件码索引",starters:{javascript:`function solve(input) {
  const { capacity, operations } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    capacity, operations = input["capacity"], input["operations"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long capacity = input.get("capacity").asLong();
        Json operations = input.get("operations");

        // 为每次操作记录探查次数和实际结果。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *operations = json_get(input, "operations");

    // 为每次操作记录探查次数和实际结果。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *operations = json_get(input, "operations");

    // 为每次操作记录探查次数和实际结果。
    return json_array();
}
`}},{id:"quantize-sensor-reading",title:"编码带饱和标志的定点读数",starters:{javascript:`function solve(input) {
  const { width, fractionalBits, numerator, denominator } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    width, fractional_bits = input["width"], input["fractionalBits"]
    numerator, denominator = input["numerator"], input["denominator"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"cable-echo-check",title:"复算传感器电缆的回波与接收验收",starters:{javascript:`function solve(input) {
  const { incidentMv, echo, speedMmPerNs, speedUncertaintyMmPerNs, farMv, thresholdMv } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    incident_mv, echo, far_mv = input["incidentMv"], input["echo"], input["farMv"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"sensor-log-audit",title:"核对传感器日志中的掉样与标定值",starters:{javascript:`function solve(input) {
  const { config, samples } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    config, samples = input["config"], input["samples"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"report-retries",title:"安排报告发送的重试时间",starters:{javascript:`function solve(input) {
  const { baseDelay, maxAttempts, results } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    base_delay, max_attempts, results = input["baseDelay"], input["maxAttempts"], input["results"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"device-occupancy-intervals",title:"核对设备预约的占用与重叠时间",starters:{javascript:`function solve(input) {
  const { appointments } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    appointments = input["appointments"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json appointments = input.get("appointments");

        // 保留原预约顺序，返回合并区间、占用分钟和有冲突的分钟。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *appointments = json_get(input, "appointments");

    // 保留原预约顺序，返回合并区间、占用分钟和有冲突的分钟。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *appointments = json_get(input, "appointments");

    // 保留原预约顺序，返回合并区间、占用分钟和有冲突的分钟。
    return json_object();
}
`}},{id:"logic-gate-trace",title:"逐行复算组合逻辑的真值表",starters:{javascript:`function solve(input) {
  const { gate, inputs } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    gate, inputs = input["gate"], input["inputs"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        String gate = input.get("gate").asString();
        Json inputs = input.get("inputs");

        // 按行计算 first 和 output。输出整数 0 或 1，保留原有顺序与重复行。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *gate = json_string(json_get(input, "gate"));
    const Json *inputs = json_get(input, "inputs");

    // 按行计算 first 和 output。输出整数 0 或 1，保留原有顺序与重复行。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *gate = json_string(json_get(input, "gate"));
    const Json *inputs = json_get(input, "inputs");

    // 按行计算 first 和 output。输出整数 0 或 1，保留原有顺序与重复行。
    return json_array();
}
`}},{id:"audit-cpu-pipeline",title:"核对五级流水线",starters:{javascript:`function solve(input) {
  const { forward, singlePort, program } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    forward, single_port, program = input["forward"], input["singlePort"], input["program"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        boolean forward = input.get("forward").asBoolean();
        boolean singlePort = input.get("singlePort").asBoolean();
        Json program = input.get("program");

        // 先形成这一拍的四个后续阶段，再决定是否取指、等待或冲刷。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int forward = json_boolean_value(json_get(input, "forward"));
    int singlePort = json_boolean_value(json_get(input, "singlePort"));
    const Json *program = json_get(input, "program");

    // 先形成这一拍的四个后续阶段，再决定是否取指、等待或冲刷。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int forward = json_boolean_value(json_get(input, "forward"));
    int singlePort = json_boolean_value(json_get(input, "singlePort"));
    const Json *program = json_get(input, "program");

    // 先形成这一拍的四个后续阶段，再决定是否取指、等待或冲刷。
    return json_object();
}
`}},{id:"direct-cache-trace",title:"复算四行缓存的命中与替换",starters:{javascript:`function solve(input) {
  const { lineBytes, addresses } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    line_bytes, addresses = input["lineBytes"], input["addresses"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long lineBytes = input.get("lineBytes").asLong();
        Json addresses = input.get("addresses");

        // 先读取行内的旧标签，再记录命中、调入或替换。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t lineBytes = json_integer(json_get(input, "lineBytes"));
    const Json *addresses = json_get(input, "addresses");

    // 先读取行内的旧标签，再记录命中、调入或替换。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t lineBytes = json_integer(json_get(input, "lineBytes"));
    const Json *addresses = json_get(input, "addresses");

    // 先读取行内的旧标签，再记录命中、调入或替换。
    return json_object();
}
`}},{id:"dns-cache-replay",title:"复算域名切换后的缓存应答",starters:{javascript:`function solve(input) {
  const { initial, events } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    initial, events = input["initial"], input["events"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"page-fault-counter",title:"统计 FIFO 页框缺页",starters:{javascript:`function solve(input) {
  const { capacity, pages } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    capacity, pages = input["capacity"], input["pages"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long capacity = input.get("capacity").asLong();
        Json pages = input.get("pages");

        // 按装入次序保存驻留页，命中不改变淘汰顺序。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *pages = json_get(input, "pages");

    // 按装入次序保存驻留页，命中不改变淘汰顺序。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *pages = json_get(input, "pages");

    // 按装入次序保存驻留页，命中不改变淘汰顺序。
    return json_object();
}
`}},{id:"scheduler-log-metrics",title:"从调度日志核算任务用时",starters:{javascript:`function solve(input) {
  const { jobs, runs } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    jobs, runs = input["jobs"], input["runs"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json jobs = input.get("jobs");
        Json runs = input.get("runs");

        // 保留任务原顺序。累计运行时长，并记录首次开始与末次结束。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *jobs = json_get(input, "jobs");
    const Json *runs = json_get(input, "runs");

    // 保留任务原顺序。累计运行时长，并记录首次开始与末次结束。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *jobs = json_get(input, "jobs");
    const Json *runs = json_get(input, "runs");

    // 保留任务原顺序。累计运行时长，并记录首次开始与末次结束。
    return json_array();
}
`}},{id:"bounded-buffer-wakeup",title:"复算缓冲区的等待与唤醒",starters:{javascript:`function solve(input) {
  const { capacity, initial, mode, schedule } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    capacity, initial, mode, schedule = input["capacity"], input["initial"], input["mode"], input["schedule"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long capacity = input.get("capacity").asLong();
        Json initial = input.get("initial");
        String mode = input.get("mode").asString();
        Json schedule = input.get("schedule");

        // 分别保存队列、持锁者和每个线程的阶段，每个调度步只推进选中的线程。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *initial = json_get(input, "initial");
    const char *mode = json_string(json_get(input, "mode"));
    const Json *schedule = json_get(input, "schedule");

    // 分别保存队列、持锁者和每个线程的阶段，每个调度步只推进选中的线程。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *initial = json_get(input, "initial");
    const char *mode = json_string(json_get(input, "mode"));
    const Json *schedule = json_get(input, "schedule");

    // 分别保存队列、持锁者和每个线程的阶段，每个调度步只推进选中的线程。
    return json_object();
}
`}},{id:"expression-stack-machine",title:"执行表达式栈指令",starters:{javascript:`function solve(input) {
  const { instructions, bindings } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    instructions, bindings = input["instructions"], input["bindings"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"snapshot-visible-value",title:"计算快照可见的版本",starters:{javascript:`function solve(input) {
  const { versions, snapshots } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    versions, snapshots = input["versions"], input["snapshots"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"replica-read-replay",title:"从应用版本选择可读副本",starters:{javascript:`function solve(input) {
  const { policy, initial, events } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    policy, initial, events = input["policy"], input["initial"], input["events"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"topic-report",title:"交付可核对的分主题学习报告",starters:{javascript:`function solve(input) {
  const { records, minMinutes } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    records, min_minutes = input["records"], input["minMinutes"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"paired-timing",title:"计算同批输入的配对性能差",starters:{javascript:`function solve(input) {
  const { baseline, candidate } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    baseline, candidate = input["baseline"], input["candidate"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"report-save-recovery",title:"复算报告落盘与中断恢复",starters:{javascript:`function solve(input) {
  const { method, stop } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    method, stop = input["method"], input["stop"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        String method = input.get("method").asString();
        long stop = input.get("stop").asLong();

        // 分别维护正式文件所见、恢复候选和程序回执。按题目给出的先后顺序执行到 stop。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *method = json_string(json_get(input, "method"));
    int64_t stop = json_integer(json_get(input, "stop"));

    // 分别维护正式文件所见、恢复候选和程序回执。按题目给出的先后顺序执行到 stop。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *method = json_string(json_get(input, "method"));
    int64_t stop = json_integer(json_get(input, "stop"));

    // 分别维护正式文件所见、恢复候选和程序回执。按题目给出的先后顺序执行到 stop。
    return json_object();
}
`}},{id:"pivot-linear-system",title:"带部分主元求解线性方程组",starters:{javascript:`function solve(input) {
  const { rows, strategy, digits } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    rows, strategy, digits = input["rows"], input["strategy"], input["digits"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json rows = input.get("rows");
        String strategy = input.get("strategy").asString();
        long digits = input.get("digits").asLong();

        // 保留原始矩阵。工作矩阵逐列消元并量化，唯一解回代后用原始值计算残差。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *rows = json_get(input, "rows");
    const char *strategy = json_string(json_get(input, "strategy"));
    int64_t digits = json_integer(json_get(input, "digits"));

    // 保留原始矩阵。工作矩阵逐列消元并量化，唯一解回代后用原始值计算残差。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *rows = json_get(input, "rows");
    const char *strategy = json_string(json_get(input, "strategy"));
    int64_t digits = json_integer(json_get(input, "digits"));

    // 保留原始矩阵。工作矩阵逐列消元并量化，唯一解回代后用原始值计算残差。
    return json_object();
}
`}},{id:"sensor-pca-reconstruction",title:"双传感器主成分重建",starters:{javascript:`function solve(input) {
  const { points, probe, components, ddof } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    points, probe = input["points"], input["probe"]
    components, ddof = input["components"], input["ddof"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json points = input.get("points");
        Json probe = input.get("probe");
        long components = input.get("components").asLong();
        long ddof = input.get("ddof").asLong();

        // 用训练点求主轴，重建训练点和探针。输出前才将结果转换成整数。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *points = json_get(input, "points");
    const Json *probe = json_get(input, "probe");
    int64_t components = json_integer(json_get(input, "components"));
    int64_t ddof = json_integer(json_get(input, "ddof"));

    // 用训练点求主轴，重建训练点和探针。输出前才将结果转换成整数。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *points = json_get(input, "points");
    const Json *probe = json_get(input, "probe");
    int64_t components = json_integer(json_get(input, "components"));
    int64_t ddof = json_integer(json_get(input, "ddof"));

    // 用训练点求主轴，重建训练点和探针。输出前才将结果转换成整数。
    return json_object();
}
`}},{id:"group-split-audit",title:"核对分组划分与同组泄漏",starters:{javascript:`function solve(input) {
  const { records, train, test, fallback } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    records, train, test, fallback = input["records"], input["train"], input["test"], input["fallback"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json records = input.get("records");
        Json train = input.get("train");
        Json test = input.get("test");
        long fallback = input.get("fallback").asLong();

        // 只用训练记录记住对象标签，按测试顺序核对预测和共享对象。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *records = json_get(input, "records");
    const Json *train = json_get(input, "train");
    const Json *test = json_get(input, "test");
    int64_t fallback = json_integer(json_get(input, "fallback"));

    // 只用训练记录记住对象标签，按测试顺序核对预测和共享对象。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *records = json_get(input, "records");
    const Json *train = json_get(input, "train");
    const Json *test = json_get(input, "test");
    int64_t fallback = json_integer(json_get(input, "fallback"));

    // 只用训练记录记住对象标签，按测试顺序核对预测和共享对象。
    return json_object();
}
`}},{id:"ticket-threshold-audit",title:"核算工单阈值与渠道误判成本",starters:{javascript:`function solve(input) {
  const { rows, threshold, fpCost, fnCost } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    rows, threshold = input["rows"], input["threshold"]
    fp_cost, fn_cost = input["fpCost"], input["fnCost"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"three-way-config-merge",title:"找出配置文件的合并冲突",starters:{javascript:`function solve(input) {
  const { base, current, incoming } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    base, current, incoming = input["base"], input["current"], input["incoming"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"affine-transform-replay",title:"重放点与方向的二维变换",starters:{javascript:`function solve(input) {
  const { point, direction, scale, turn, translation, order } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    point, direction = input["point"], input["direction"]
    scale, turn = input["scale"], input["turn"]
    translation, order = input["translation"], input["order"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json point = input.get("point");
        Json direction = input.get("direction");
        Json scale = input.get("scale");
        long turn = input.get("turn").asLong();
        Json translation = input.get("translation");
        Json order = input.get("order");

        // 先记录起始状态。每完成一次操作，就保存点与方向的新状态。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *point = json_get(input, "point");
    const Json *direction = json_get(input, "direction");
    const Json *scale = json_get(input, "scale");
    int64_t turn = json_integer(json_get(input, "turn"));
    const Json *translation = json_get(input, "translation");
    const Json *order = json_get(input, "order");

    // 先记录起始状态。每完成一次操作，就保存点与方向的新状态。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *point = json_get(input, "point");
    const Json *direction = json_get(input, "direction");
    const Json *scale = json_get(input, "scale");
    int64_t turn = json_integer(json_get(input, "turn"));
    const Json *translation = json_get(input, "translation");
    const Json *order = json_get(input, "order");

    // 先记录起始状态。每完成一次操作，就保存点与方向的新状态。
    return json_object();
}
`}},{id:"camera-grid-projection",title:"用代码算出三维模型在屏幕上的落点",starters:{javascript:`function solve(input) {
  const { view, vertices } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    view, vertices = input["view"], input["vertices"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json view = input.get("view");
        Json vertices = input.get("vertices");

        // 先判断裁剪，再把相机坐标投到屏幕网格。
        return Json.array();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *view = json_get(input, "view");
    const Json *vertices = json_get(input, "vertices");

    // 先判断裁剪，再把相机坐标投到屏幕网格。
    return json_array();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *view = json_get(input, "view");
    const Json *vertices = json_get(input, "vertices");

    // 先判断裁剪，再把相机坐标投到屏幕网格。
    return json_array();
}
`}},{id:"near-plane-clip",title:"裁剪跨越近面的三角形",starters:{javascript:`function solve(input) {
  const { near, vertices } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    near, vertices = input["near"], input["vertices"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long near = input.get("near").asLong();
        Json vertices = input.get("vertices");

        // 先为每条边保存精确交点，再计算投影并舍入。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t near = json_integer(json_get(input, "near"));
    const Json *vertices = json_get(input, "vertices");

    // 先为每条边保存精确交点，再计算投影并舍入。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t near = json_integer(json_get(input, "near"));
    const Json *vertices = json_get(input, "vertices");

    // 先为每条边保存精确交点，再计算投影并舍入。
    return json_object();
}
`}},{id:"depth-buffer-replay",title:"逐像素比较深度并决定遮挡",starters:{javascript:`function solve(input) {
  const { width, height, rule, fragments } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    width, height = input["width"], input["height"]
    rule, fragments = input["rule"], input["fragments"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long width = input.get("width").asLong();
        long height = input.get("height").asLong();
        String rule = input.get("rule").asString();
        Json fragments = input.get("fragments");

        // 按顺序比较深度，用 64 位整数计算交叉乘积。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t width = json_integer(json_get(input, "width"));
    int64_t height = json_integer(json_get(input, "height"));
    const char *rule = json_string(json_get(input, "rule"));
    const Json *fragments = json_get(input, "fragments");

    // 按顺序比较深度，用 64 位整数计算交叉乘积。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t width = json_integer(json_get(input, "width"));
    int64_t height = json_integer(json_get(input, "height"));
    const char *rule = json_string(json_get(input, "rule"));
    const Json *fragments = json_get(input, "fragments");

    // 按顺序比较深度，用 64 位整数计算交叉乘积。
    return json_object();
}
`}},{id:"diffuse-lighting",title:"从表面法向算出漫反射颜色",starters:{javascript:`function solve(input) {
  const { normal, light, material, strength } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    normal, light = input["normal"], input["light"]
    material, strength = input["material"], input["strength"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json normal = input.get("normal");
        Json light = input.get("light");
        Json material = input.get("material");
        double strength = input.get("strength").asDouble();

        // 先缩放和归一化方向，再编码完整的线性分量。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *normal = json_get(input, "normal");
    const Json *light = json_get(input, "light");
    const Json *material = json_get(input, "material");
    double strength = json_real(json_get(input, "strength"));

    // 先缩放和归一化方向，再编码完整的线性分量。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *normal = json_get(input, "normal");
    const Json *light = json_get(input, "light");
    const Json *material = json_get(input, "material");
    double strength = json_real(json_get(input, "strength"));

    // 先缩放和归一化方向，再编码完整的线性分量。
    return json_object();
}
`}},{id:"kmeans-iteration",title:"给传感器读数分组并更新质心",starters:{javascript:`function solve(input) {
  const { points, seedIds } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    points, seed_ids = input["points"], input["seedIds"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"raster-coverage-audit",title:"用代码核对像素覆盖与重复绘制",starters:{javascript:`function solve(input) {
  const { reference, hits } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    reference, hits = input["reference"], input["hits"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json reference = input.get("reference");
        Json hits = input.get("hits");

        // 逐格比较掩码，再独立检查重复归属。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *reference = json_get(input, "reference");
    const Json *hits = json_get(input, "hits");

    // 逐格比较掩码，再独立检查重复归属。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *reference = json_get(input, "reference");
    const Json *hits = json_get(input, "hits");

    // 逐格比较掩码，再独立检查重复归属。
    return json_object();
}
`}},{id:"replay-pickup-deadline",title:"用记录时钟复跑图书取书预约",starters:{javascript:`function solve(input) {
  const { expiresAt, events } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    expires_at, events = input["expiresAt"], input["events"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"first-replay-divergence",title:"定位两条预约轨迹的首次偏离",starters:{javascript:`function solve(input) {
  const { reference, candidate } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    reference, candidate = input["reference"], input["candidate"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"audit-repeatability",title:"复查同版本同种子的重复运行",starters:{javascript:`function solve(input) {
  const { referenceVersion, runs } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    reference_version, runs = input["referenceVersion"], input["runs"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"knapsack-capacity-limit",title:"为限重工具清单挑选物品",starters:{javascript:`function solve(input) {
  const { capacity, items } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    capacity, items = input["capacity"], input["items"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        long capacity = input.get("capacity").asLong();
        Json items = input.get("items");

        // 逐件更新容量对应的最高价值。
        return Json.number(0);
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *items = json_get(input, "items");

    // 逐件更新容量对应的最高价值。
    return json_number(0);
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    int64_t capacity = json_integer(json_get(input, "capacity"));
    const Json *items = json_get(input, "items");

    // 逐件更新容量对应的最高价值。
    return json_number(0);
}
`}},{id:"parallel-reduction-rounds",title:"复算分区汇总的归约排程",starters:{javascript:`function solve(input) {
  const { values, workers } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    values, workers = input["values"], input["workers"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"study-service-query",title:"为学习记录服务实现搜索",starters:{javascript:`function solve(input) {
  const { records, query } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    records, query = input["records"], input["query"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json records = input.get("records");
        String query = input.get("query").asString();

        // 清理查询词，再检查每一条记录，保留输入顺序并累计分钟。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *records = json_get(input, "records");
    const char *query = json_string(json_get(input, "query"));

    // 清理查询词，再检查每一条记录，保留输入顺序并累计分钟。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *records = json_get(input, "records");
    const char *query = json_string(json_get(input, "query"));

    // 清理查询词，再检查每一条记录，保留输入顺序并累计分钟。
    return json_object();
}
`}},{id:"study-service-retry",title:"让重复请求只保存一条记录",starters:{javascript:`function solve(input) {
  const { requests } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    requests = input["requests"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        Json requests = input.get("requests");

        // 按顺序处理请求。只在首次合法创建时登记请求键和分配编号。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *requests = json_get(input, "requests");

    // 按顺序处理请求。只在首次合法创建时登记请求键和分配编号。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const Json *requests = json_get(input, "requests");

    // 按顺序处理请求。只在首次合法创建时登记请求键和分配编号。
    return json_object();
}
`}},{id:"study-service-release",title:"用冒烟检查判定发布能否通过",starters:{javascript:`function solve(input) {
  const { version, checks, observations } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    version, checks, observations = input["version"], input["checks"], input["observations"]
    # 在这里实现处理逻辑。
    return None
`,java:`public class Learner {
    public static Json solve(Json input) {
        String version = input.get("version").asString();
        Json checks = input.get("checks");
        Json observations = input.get("observations");

        // 只按目标版本核对，各项缺失或不匹配的检查都要列出。
        return Json.object();
    }
}
`,c:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *version = json_string(json_get(input, "version"));
    const Json *checks = json_get(input, "checks");
    const Json *observations = json_get(input, "observations");

    // 只按目标版本核对，各项缺失或不匹配的检查都要列出。
    return json_object();
}
`,cpp:`#include "shiji-json.h"

Json *solve(const Json *input) {
    const char *version = json_string(json_get(input, "version"));
    const Json *checks = json_get(input, "checks");
    const Json *observations = json_get(input, "observations");

    // 只按目标版本核对，各项缺失或不匹配的检查都要列出。
    return json_object();
}
`}},{id:"delayed-label-monitor",title:"核对延迟标签与分组误差",starters:{javascript:`function solve(input) {
  const { asOf, minLabels, limit, rows } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    as_of, min_labels, limit, rows = (input[k] for k in ("asOf", "minLabels", "limit", "rows"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"filter-reference-audit",title:"定位卷积图框与内部的误差",starters:{javascript:`function solve(input) {
  const { pixels, kernel, padding, candidate } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    pixels, kernel, padding, candidate = (input[k] for k in ("pixels", "kernel", "padding", "candidate"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"import-study-tsv",title:"把学习表格整理成有效记录",starters:{javascript:`function solve(input) {
  const { text } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    text = input["text"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"priority-queue-audit",title:"找出优先队列的第一个失效操作",starters:{javascript:`function solve(input) {
  const { operations, observed } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    operations, observed = input["operations"], input["observed"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"reconcile-cohort-groups",title:"复算看板的分组人数与总体",starters:{javascript:`function solve(input) {
  const { window, learners, memberships } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    window, learners, memberships = (input[k] for k in ("window", "learners", "memberships"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"perspective-uv-sample",title:"复算透视 UV 与纹素坐标",starters:{javascript:`function solve(input) {
  const { weights, w, uv, size } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    weights, w, uv, size = (input[key] for key in ("weights", "w", "uv", "size"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"gradient-backtrack-step",title:"用回溯准则接受一次梯度更新",starters:{javascript:`function solve(input) {
  const { point, kappa, initialStep, armijo, shrink } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    point, kappa, initial_step, armijo, shrink = (input[key] for key in ("point", "kappa", "initialStep", "armijo", "shrink"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"journal-valid-prefix",title:"恢复有效提交前缀",starters:{javascript:`function solve(input) {
  const { initial, log } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    initial, log = input["initial"], input["log"]
    # 在这里实现处理逻辑。
    return None
`}},{id:"packet-route-trace",title:"复算 IPv4 分组的逐跳路径",starters:{javascript:`function solve(input) {
  const { start, destination, ttl, routes, links } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    start, destination, ttl, routes, links = (input[key] for key in ("start", "destination", "ttl", "routes", "links"))
    # 在这里实现处理逻辑。
    return None
`}},{id:"verify-batch-savepoint",title:"复算批次保存点与回执",starters:{javascript:`function solve(input) {
  const { initial, policy, requests } = input;
  // 在这里实现处理逻辑。
  return null;
}
`,python:`def solve(input):
    initial, policy, requests = (input[key] for key in ("initial", "policy", "requests"))
    # 在这里实现处理逻辑。
    return None
`}}];var f=Object.freeze({javascript:"JavaScript",python:"Python",java:"Java",c:"C",cpp:"C++"}),te=16e3,N=(e,t)=>"zhiwei:code:v1:"+e+":"+t,ne="zhiwei:code:v1:recent-drafts",Re="zhiwei:code:v1:last-exercise",re=(e,t)=>Object.hasOwn(f,t)&&(!e||Object.hasOwn(e.starters,t));function E(e,t){let n=e?.trim();return!!(n&&n!==t.trim())}function se(e){return typeof e!="string"||!e||e.length>4096?void 0:/^(?:[\w.!~*'()-]|%[0-9a-fA-F]{2})+$/u.exec(e)?.[0]===e?e:void 0}function ie(e){try{let t=JSON.parse(globalThis.localStorage.getItem(ne));if(Array.isArray(t))return t.filter(n=>{let r=e.get(n?.id);return r&&re(r,n?.language)})}catch{}return[]}function T(e,t){try{let n=globalThis.localStorage.getItem(N(e,t));return typeof n=="string"?n.slice(0,te):null}catch{return null}}function ae(e,t=T,n=new Map(e.map(r=>[r.id,r]))){let r=(o,i)=>E(t(o.id,i),o.starters[i]),s=(o,i,c)=>({id:o.id,title:o.title,language:i,languageLabel:f[i],href:"#/code/"+o.id+(c?"/trace/"+c:"")+"/language/"+i});for(let{id:o,language:i,sampleId:c}of ie(n)){let l=n.get(o);if(r(l,i))return s(l,i,se(c))}let a;try{a=n.get(globalThis.localStorage.getItem(Re))}catch{}for(let o of a?[a,...e]:e){let i=Object.keys(o.starters).find(c=>r(o,c));if(i)return s(o,i)}return null}var P=Object.freeze([{id:"all",label:"全部练习",icon:"practice"},{id:"foundation",label:"计算机入门",icon:"home",aliases:"零基础 语言基础 beginner"},{id:"algorithms",label:"算法与数据结构",icon:"graph",aliases:"算法设计 数据结构 algorithms data structures"},{id:"graphics",label:"空间计算与图形",icon:"lab",aliases:"二维 三维 2D 3D 计算机图形学 computer graphics"},{id:"systems",label:"系统与硬件",icon:"systems",aliases:"计算机系统 硬件系统 computer systems hardware"},{id:"data",label:"数据与科研",icon:"research",aliases:"数据方法 科研实验 data research"},{id:"development",label:"软件开发",icon:"code",aliases:"开发技能 软件工程 实际项目 software development"}]),x=Object.freeze([{id:"all",label:"全部阶段"},{id:"foundation",label:"基础入门"},{id:"algorithms",label:"核心算法实作"},{id:"systems",label:"系统与工程实作"},{id:"research",label:"研究与验证"}]),M=120,oe="#/code/catalogue",Be=new Map(P.map(e=>[e.id,e])),De=new Map(x.map(e=>[e.id,e])),He=new Set(b.map(e=>e.id));function Ve(e){return typeof e!="string"?"":[...e.replace(/[\u0000-\u001F\u007F]/gu," ").replace(/[\uD800-\uDFFF]/gu,"�")].slice(0,M).join("").trim()}function Ke(e){return e.normalize("NFKC").toLowerCase().replace(/[‐‑‒–—−]/gu,"-").replace(/\ba\s*\*/gu,"astar ").replace(/(\p{Script=Han})([a-z0-9])/gu,"$1 $2").replace(/([a-z0-9])(\p{Script=Han})/gu,"$1 $2")}function ce(e){return Ke(e).match(/[\p{L}\p{N}]+/gu)??[]}function y(e){let t=e??{};return{topic:Be.has(t.topic)?t.topic:"all",stage:De.has(t.stage)?t.stage:"all",query:Ve(t.query),from:He.has(t.from)?t.from:null,...Object.hasOwn(f,t.language)?{language:t.language}:{},...["new","draft","passed"].includes(t.progress)?{progress:t.progress}:{}}}function J(e={}){let{topic:t,stage:n,query:r,from:s,language:a,progress:o}=y(e);return t==="all"&&n==="all"&&!r&&!s&&!a&&!o?oe:oe+"/"+t+(n==="all"?"":"/stage/"+n)+(r?"/q/"+encodeURIComponent(r):"")+(a?"/language/"+a:"")+(o?"/progress/"+o:"")+(s?"/from/"+s:"")}function C(e=[]){if(!Array.isArray(e))return y();let[t,...n]=e,r=["stage","q","language","progress","from"].includes(t),s=r?"all":t,a=r?e:n,o={topic:s},i=new Set;for(let c=0;c<a.length&&a[c]!==void 0;c+=2){let l=a[c],g=a[c+1];if(i.has(l)||typeof g!="string"||g.includes("/"))return y();if(i.add(l),["stage","language","progress"].includes(l))o[l]=g;else if(l==="from")o.from=g;else if(l==="q"){if(g.length>M*12)continue;try{o.query=decodeURIComponent(g)}catch{o.query=""}}else return y()}return y(o)}var F={upload:"M12 17V3m-5 5 5-5 5 5M3 16v6h18v-6",user:"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 22v-3a8 8 0 0 1 16 0v3",book:"M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15",arrow:"M4 12h16m-6-6 6 6-6 6",search:"m20 20-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0",graph:"M12 4 4 19h16L12 4M4 19l8-7 8 7M12 4v12",cube:"m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7m9 5v10",code:"m8 5-7 7 7 7m8-14 7 7-7 7m-3-15-2 16",chart:"M4 20V10m8 10V4m8 16V7M2 22h21",check:"m5 12 4 4 10-10",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2",file:"M5 2h10l4 4v16H5zM15 2v5h4M8 11h8M8 15h8M8 19h5",play:"m7 3 14 9-14 9z",refresh:"M20 7V2m0 5h-5 M20 7a9 9 0 1 0 1 9",notes:"M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h4",flask:"M9 2h6M10 2v7L3 20q0 2 2 2h14q2 0 2-2L14 9V2M7 15h10",download:"M12 2v14m-5-5 5 5 5-5M3 16v6h18v-6",bookmark:"M5 2h14v20l-7-5-7 5z",home:"m2 10 10-8 10 8M5 8v13h14V8M10 21v-8h4v8",plus:"M12 4v16M4 12h16",minus:"M4 12h16",expand:"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",settings:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",calendar:"M3 5h18v17H3zM7 2v6m10-6v6M3 10h18m-14 4h2m3 0h2m3 0h2m-12 4h2m3 0h2",science:"M4 3h16M12 3l6 13M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 5v15",wave:"M2 8c3-8 7 8 10 0s7 8 10 0M2 16c3-8 7 8 10 0s7 8 10 0",data:"M3 21h18M5 17v-5m5 5V8m5 9V4m5 13V2",table:"M3 4h18v16H3zM3 9h18M8 4v16M14 9v11M3 14h18",save:"M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-7h8v7",target:"M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4M12 12l9-9M16 3h5v5",filter:"M3 5h18M6 12h12M9 19h6M7 3v4M17 10v4M12 17v4",alert:"M12 3 2 20h20L12 3Zm0 6v5m0 3v.25",layers:"m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5m-18 5 9 5 9-5",route:"M5 4v10a5 5 0 0 0 5 5h8M15 15l4 4-4 4M8 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0",curve:"M2 20h20M4 22V2M4 18C9 18 9 3 13 5s3 13 9-1",sun:"M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",close:"m5 5 14 14M5 19 19 5",help:"M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0"};function Qe(e,t){return'<svg class="icon '+p(t)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+e+'"/></svg>'}function d(e,t=""){return Qe(Object.hasOwn(F,e)?F[e]:F.book,t)}function p(e=""){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function R(e,t,n=""){return'<a class="'+n+'" href="'+p(e)+'">'+t+"</a>"}var $e=Symbol.for("zhiwei:shell-art"),{artwork:le,sources:B}=globalThis[$e]??={artwork:typeof SHIJI_SHELL_ART>"u"?{}:SHIJI_SHELL_ART,sources:new Map};function pe(e){if(!Object.hasOwn(le,e))return"assets/"+e;if(!B.has(e)){let t=Uint8Array.from(atob(le[e]),n=>n.charCodeAt(0));B.set(e,URL.createObjectURL(new Blob([t],{type:"image/webp"})))}return B.get(e)}var Ue=new Set(["home","course","lab","graph","practice","project","notes","search","code","research","systems","data","calendar","journal","settings"]);function Ge(e){return Ue.has(e)?'<img class="illustrated-icon" src="assets/learning-icons/'+e+'.webp" width="128" height="128" alt="" decoding="async">':""}var ue=["home","lab","course","graph","practice","project","notes","code","research"];function D(e){let t=ue.indexOf(e);if(t<0)return Ge(e);let n=100*t/(ue.length-1);return'<img class="illustrated-icon nav-tile" src="'+pe("learning-icons/navigation.webp")+'" width="23" height="23" alt="" style="object-position:'+n+'% center" decoding="async">'}var de=[{id:"utf8-byte-budget",title:"核算文本文件的 UTF-8 字节数",description:"保留字符原来的码点顺序，计算写入文件时每项占几字节。",href:"#/code/utf8-byte-budget",topic:"foundation",stage:"foundation",course:{id:"cs-computer-use",title:"计算机入门与数字工具"},chapter:{id:"cs-computer-use-editor",title:"文本编辑、保存与字符编码",href:"#/learn/cs-computer-use/cs-computer-use-editor"},module:{id:"foundations",title:"计算机基础",href:"#/computer/foundations"},lab:{id:"textBytes",title:"文本怎样变成字节",href:"#/experiments/textBytes/from/n-cs-computer-use-editor"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"utf8 byte budget 核算文本文件的 utf 8 字节数 保留字符原来的码点顺序 计算写入文件时每项占几字节 学习日志需要在保存前显示 utf 8 文件大小 遍历原文字 按 unicode 标量值的范围计算每项的字节数 并求总数 文件直接写入原有文字 字节数从第一个字符累计 cs computer use 计算机入门与数字工具 cs computer use editor 文本编辑 保存与字符编码 计算机基础 计算机入门 零基础 语言基础 beginner 基础入门 文本怎样变成字节 unicode utf 8 utf8 字符编码 文件大小 javascript python utf8bytebudget utf8 utf8 cscomputeruse cscomputeruseeditor utf8"},{id:"study-minutes",title:"统计今天的学习用时",description:"把多段学习记录合成一个总分钟数，检查空列表和零分钟记录。",href:"#/code/study-minutes",topic:"foundation",stage:"foundation",course:{id:"cs-programming",title:"编程基础"},chapter:{id:"programming-control",title:"条件与循环",href:"#/learn/cs-programming/programming-control"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:{id:"studyMinutes",title:"第一段程序推演台",href:"#/experiments/studyMinutes"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"study minutes 统计今天的学习用时 把多段学习记录合成一个总分钟数 检查空列表和零分钟记录 拾迹分几次完成了今天的学习 编写函数 把每段记录的分钟数加起来 供学习看板显示今日总用时 cs programming 编程基础 programming control 条件与循环 编程基础 计算机入门 零基础 语言基础 beginner 基础入门 第一段程序推演台 第一段代码 零基础 入门 逐行执行 变量 循环 条件 分支 累计 求和 学习用时 伪代码 javascript python javascript python java c c 本机编译 离线练习 studyminutes csprogramming programmingcontrol"},{id:"filtered-study-minutes",title:"只累计达到门槛的学习用时",description:"逐条读取用时，先判断是否达到门槛，再决定是否累计。",href:"#/code/filtered-study-minutes",topic:"foundation",stage:"foundation",course:{id:"cs-programming",title:"编程基础"},chapter:{id:"programming-control",title:"条件与循环",href:"#/learn/cs-programming/programming-control"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:{id:"studyMinutes",title:"第一段程序推演台",href:"#/experiments/studyMinutes"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"filtered study minutes 只累计达到门槛的学习用时 逐条读取用时 先判断是否达到门槛 再决定是否累计 拾迹的学习看板可以按最低时长查看记录 写一个函数 把达到最低时长的学习记录加起来 给看板显示合计 cs programming 编程基础 programming control 条件与循环 编程基础 计算机入门 零基础 语言基础 beginner 基础入门 第一段程序推演台 第一段代码 零基础 入门 逐行执行 变量 循环 条件 分支 累计 求和 学习用时 伪代码 javascript python javascript python java c c 本机编译 离线练习 filteredstudyminutes csprogramming programmingcontrol"},{id:"import-study-tsv",title:"把学习表格整理成有效记录",description:"读入一段制表文本，保留课题编号、主题和数字用时，并指出需要修正的原文行。",href:"#/code/import-study-tsv",topic:"foundation",stage:"foundation",course:{id:"cs-first-records",title:"从文本文件到第一份记录"},chapter:{id:"cs-first-records-report-accepted",title:"报告错误行，累计有效用时",href:"#/learn/cs-first-records/cs-first-records-report-accepted"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:{id:"studyMinutes",title:"第一段程序推演台",href:"#/experiments/studyMinutes/from/n-cs-first-records-report-accepted"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"import study tsv 把学习表格整理成有效记录 读入一段制表文本 保留课题编号 主题和数字用时 并指出需要修正的原文行 给学习看板编写一个导入检查函数 收到表格后 提取有效的学习记录 保留需要修改的行号和原因 让用户能修正后重新导入 cs first records 从文本文件到第一份记录 cs first records report accepted 报告错误行 累计有效用时 编程基础 计算机入门 零基础 语言基础 beginner 基础入门 第一段程序推演台 第一段代码 零基础 入门 逐行执行 变量 循环 条件 分支 累计 求和 学习用时 伪代码 javascript python javascript python importstudytsv csfirstrecords csfirstrecordsreportaccepted"},{id:"valid-study-records",title:"为学习报告筛选有效记录",description:"区分字段合法性和筛选条件，避免把文本或空白混入统计。",href:"#/code/valid-study-records",topic:"foundation",stage:"foundation",course:{id:"cs-cli-project",title:"命令行程序与数据实作"},chapter:{id:"cs-cli-project-read-json",title:"读取 UTF-8 文件并核对记录",href:"#/learn/cs-cli-project/cs-cli-project-read-json"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:{id:"textBytes",title:"文本怎样变成字节",href:"#/experiments/textBytes"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"valid study records 为学习报告筛选有效记录 区分字段合法性和筛选条件 避免把文本或空白混入统计 学习记录从多个页面合并 可能有错误类型或空主题 返回有效且达到最低用时的原记录 供下一步汇总 cs cli project 命令行程序与数据实作 cs cli project read json 读取 utf 8 文件并核对记录 编程基础 计算机入门 零基础 语言基础 beginner 基础入门 文本怎样变成字节 unicode utf 8 utf8 字符编码 文件大小 javascript python validstudyrecords cscliproject cscliprojectreadjson utf8 utf8"},{id:"device-occupancy-intervals",title:"核对设备预约的占用与重叠时间",description:"合并半开区间，分别核算设备被预约的时长和有冲突的时长。",href:"#/code/device-occupancy-intervals",topic:"foundation",stage:"foundation",course:{id:"cs-program-design",title:"程序设计方法"},chapter:{id:"cs-program-design-interval-case",title:"综合案例：核对设备占用时间",href:"#/learn/cs-program-design/cs-program-design-interval-case"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:{id:"intervalMerge",title:"设备预约区间合并",href:"#/experiments/intervalMerge/from/n-cs-program-design-interval-case"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"device occupancy intervals 核对设备预约的占用与重叠时间 合并半开区间 分别核算设备被预约的时长和有冲突的时长 根据一整天的预约记录整理实际占用时段 重复或重叠的预约只占用同一台设备 核算冲突时 每分钟即使同时有三条以上预约 也只计一次 cs program design 程序设计方法 cs program design interval case 综合案例 核对设备占用时间 编程基础 计算机入门 零基础 语言基础 beginner 基础入门 设备预约区间合并 区间合并 半开区间 设备预约 累计占用 重叠分钟 时间轴 排序 扫描 interval merge javascript python java c c 本机编译 离线练习 deviceoccupancyintervals csprogramdesign csprogramdesignintervalcase"},{id:"logic-gate-trace",title:"逐行复算组合逻辑的真值表",description:"保留每行的中间信号与输出，用相同的三个输入比较 AND、OR 和 XOR。",href:"#/code/logic-gate-trace",topic:"systems",stage:"foundation",course:{id:"cs-digital",title:"数字逻辑与计算机组成"},chapter:{id:"digital-logic",title:"逻辑门与真值表",href:"#/learn/cs-digital/digital-logic"},module:{id:"hardware",title:"数字电路与计算机组成",href:"#/computer/hardware"},lab:{id:"gates",title:"逻辑门电路",href:"#/experiments/gates/from/a-digital-logic"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"logic gate trace 逐行复算组合逻辑的真值表 保留每行的中间信号与输出 用相同的三个输入比较 and or 和 xor 给组合电路写一个真值表核对程序 先把 a 和 b 送入指定的逻辑门 再将该门的结果与 c 做异或 记录两级信号 方便对照实验定位哪一层出现差异 cs digital 数字逻辑与计算机组成 digital logic 逻辑门与真值表 数字电路与计算机组成 计算机组成 数字电路 定点 补码 系统与硬件 计算机系统 硬件系统 computer systems hardware 基础入门 逻辑门电路 logic gates 数字电路 逻辑运算 javascript python java c c 本机编译 离线练习 logicgatetrace csdigital digitallogic"},{id:"first-sensor-reading",title:"定位第一条相同的传感器读数",description:"用二分查找处理重复值、空输入和未命中。",href:"#/code/first-sensor-reading",topic:"algorithms",stage:"algorithms",course:{id:"cs-algorithms",title:"数据结构与算法"},chapter:{id:"binary-search",title:"二分查找：每次排除一半",href:"#/learn/cs-algorithms/binary-search"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"binary",title:"二分查找",href:"#/experiments/binary"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"first sensor reading 定位第一条相同的传感器读数 用二分查找处理重复值 空输入和未命中 采样仪已经按读数从小到大排列了记录 并保留相同读数的原顺序 定位第一条等于目标的记录 供界面跳到它对应的时间 cs algorithms 数据结构与算法 binary search 二分查找 每次排除一半 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 二分查找 binary search 有序数组 查找首个位置 javascript python java c c 本机编译 离线练习 firstsensorreading csalgorithms binarysearch"},{id:"array-byte-address",title:"按下标定位记录的首字节",description:"为采集芯片计算数组中每条记录的起始地址，逐次拒绝越界请求。",href:"#/code/array-byte-address",topic:"algorithms",stage:"algorithms",course:{id:"cs-sequences",title:"线性数据结构"},chapter:{id:"cs-sequences-1",title:"数组寻址",href:"#/learn/cs-sequences/cs-sequences-1"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"arrayAddress",title:"数组寻址",href:"#/experiments/arrayAddress/from/n-cs-sequences-1"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"array byte address 按下标定位记录的首字节 为采集芯片计算数组中每条记录的起始地址 逐次拒绝越界请求 芯片把等宽的采样记录连续存入缓冲区 中间没有空隙 读取程序按下标请求记录 可能重复 跳读或越界 请模拟寻址 返回每次请求对应的首字节地址 cs sequences 线性数据结构 cs sequences 1 数组寻址 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 数组寻址 array 数组寻址 基址 下标 字节 偏移量 越界 javascript python java c c 本机编译 离线练习 arraybyteaddress cssequences cssequences1"},{id:"service-queue",title:"模拟打印任务排队",description:"用先进先出规则处理交错的入队、服务与空队列事件。",href:"#/code/service-queue",topic:"algorithms",stage:"algorithms",course:{id:"cs-sequences",title:"线性数据结构"},chapter:{id:"cs-sequences-6",title:"队列与环缓冲",href:"#/learn/cs-sequences/cs-sequences-6"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"queueFeedback",title:"队列与拥塞反馈",href:"#/experiments/queueFeedback"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"service queue 模拟打印任务排队 用先进先出规则处理交错的入队 服务与空队列事件 实验室的一台打印机每次只领取一项任务 按顺序回放事件 找出每次领取到了哪个任务 以及最终还剩下哪些任务 cs sequences 线性数据结构 cs sequences 6 队列与环缓冲 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 队列与拥塞反馈 javascript python java c c 本机编译 离线练习 servicequeue cssequences cssequences6"},{id:"stable-dispatch-queue",title:"按优先级领取实验室任务",description:"处理交错的任务到达和领取。同优先级时，先到的任务先领取。",href:"#/code/stable-dispatch-queue",topic:"algorithms",stage:"algorithms",course:{id:"cs-trees",title:"树、堆与索引"},chapter:{id:"cs-trees-5",title:"优先队列",href:"#/learn/cs-trees/cs-trees-5"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"priorityQueue",title:"优先队列推演台",href:"#/experiments/priorityQueue"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"stable dispatch queue 按优先级领取实验室任务 处理交错的任务到达和领取 同优先级时 先到的任务先领取 实验室收到设备巡检和报修任务 每次有人领取任务时 需要从当前等待列表中选择优先级数字最小的任务 数字相同时 先提交的任务先领取 cs trees 树 堆与索引 cs trees 5 优先队列 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 优先队列推演台 priority queue binary heap min heap 二叉堆 最小堆 任务排队 排程 堆顶 入队 出队 上浮 下沉 sift 同优先级 先到先服务 javascript python java c c 本机编译 离线练习 stabledispatchqueue cstrees cstrees5 minheap"},{id:"parcel-hash-index",title:"实现快递柜取件码索引",description:"用线性探查处理写入、查询和删除，逐次核对返回结果及检查过的槽数。",href:"#/code/parcel-hash-index",topic:"algorithms",stage:"algorithms",course:{id:"cs-trees",title:"树、堆与索引"},chapter:{id:"cs-trees-hash-tombstones",title:"哈希索引与线性探测",href:"#/learn/cs-trees/cs-trees-hash-tombstones"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"hashIndex",title:"哈希索引推演台",href:"#/experiments/hashIndex"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"parcel hash index 实现快递柜取件码索引 用线性探查处理写入 查询和删除 逐次核对返回结果及检查过的槽数 快递柜用取件码查储物格编号 不同取件码可能从同一个槽开始探查 实现索引 使取件码在冲突 更新和删除后仍能查到正确的储物格 cs trees 树 堆与索引 cs trees hash tombstones 哈希索引与线性探测 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 哈希索引推演台 hash table hash index open addressing linear probing tombstone 哈希表 散列 开放寻址 线性探测 线性探查 删除标记 墓碑 快递柜 取件码 索引 javascript python java c c 本机编译 离线练习 parcelhashindex cstrees cstreeshashtombstones"},{id:"graph-route-bfs",title:"为巡检小车找最少经过路段的路线",description:"用队列逐层搜索，分别记录检查顺序和小车要走的路线。",href:"#/code/graph-route-bfs",topic:"algorithms",stage:"algorithms",course:{id:"cs-graphs",title:"图结构与路径算法"},chapter:{id:"cs-graphs-2",title:"广度搜索",href:"#/learn/cs-graphs/cs-graphs-2"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"traversal",title:"图搜索对照台",href:"#/computer-visual/traversal/shorter"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"graph route bfs 为巡检小车找最少经过路段的路线 用队列逐层搜索 分别记录检查顺序和小车要走的路线 巡检小车要从一个站点去另一个站点 每条通道按一段计算 用广度优先搜索找出经过路段最少的一条路线 并留下检查顺序 便于和实验回放核对 cs graphs 图结构与路径算法 cs graphs 2 广度搜索 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 图搜索对照台 javascript python java c c 本机编译 离线练习 graphroutebfs csgraphs csgraphs2"},{id:"graph-route-traversal",title:"比较两种图搜索的检查顺序和路线",description:"给 BFS 和 DFS 使用同一张巡检图，对照队列、递归分支和两条返回路线。",href:"#/code/graph-route-traversal",topic:"algorithms",stage:"algorithms",course:{id:"cs-graphs",title:"图结构与路径算法"},chapter:{id:"cs-graphs-3",title:"深度搜索",href:"#/learn/cs-graphs/cs-graphs-3"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"traversal",title:"图搜索对照台",href:"#/computer-visual/traversal/shorter"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"graph route traversal 比较两种图搜索的检查顺序和路线 给 bfs 和 dfs 使用同一张巡检图 对照队列 递归分支和两条返回路线 巡检控制台要并排显示两种寻找目标的方法 对同一张图分别实现逐层扩展的 bfs 和沿分支深入的 dfs 返回各自实际检查的站点与找到的路线 cs graphs 图结构与路径算法 cs graphs 3 深度搜索 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 图搜索对照台 javascript python java c c 本机编译 离线练习 graphroutetraversal csgraphs csgraphs3"},{id:"project-dependency-order",title:"安排项目任务顺序",description:"逐项挑出前置条件已经满足的任务。项目卡住时，找出一条闭合依赖链。",href:"#/code/project-dependency-order",topic:"algorithms",stage:"algorithms",course:{id:"cs-graphs",title:"图结构与路径算法"},chapter:{id:"cs-graphs-4",title:"拓扑排序",href:"#/learn/cs-graphs/cs-graphs-4"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"dependencyOrder",title:"排定项目任务",href:"#/experiments/dependencyOrder"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"project dependency order 安排项目任务顺序 逐项挑出前置条件已经满足的任务 项目卡住时 找出一条闭合依赖链 整理项目的采集 清洗 核对和发布流程 每步从当前可以开始的任务中取编号最小的一项 若还有任务卡住 列出它们 再沿依赖边指出一条环 cs graphs 图结构与路径算法 cs graphs 4 拓扑排序 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 排定项目任务 拓扑排序 拓扑序 任务依赖 有向无环图 dag 入度 零入度 环路 环见证 循环依赖 阻塞 kahn topological sort javascript python java c c 本机编译 离线练习 projectdependencyorder csgraphs csgraphs4"},{id:"campus-route-costs",title:"比较校园小车的两种选路指标",description:"在同一张无向图上求出最少经过道路条数和最低行驶成本。",href:"#/code/campus-route-costs",topic:"algorithms",stage:"algorithms",course:{id:"cs-graphs",title:"图结构与路径算法"},chapter:{id:"cs-graphs-5",title:"非负最短路",href:"#/learn/cs-graphs/cs-graphs-5"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"path",title:"图上选路",href:"#/algorithm-workbench/path"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"campus route costs 比较校园小车的两种选路指标 在同一张无向图上求出最少经过道路条数和最低行驶成本 校园小车要从仓库 a 到收件点 e 控制台需要分别显示最少经过几条道路和最低行驶成本 两项估计各自选择合适的路线 cs graphs 图结构与路径算法 cs graphs 5 非负最短路 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 图上选路 dijkstra 图搜索 最短路 图论 graph algorithms routing 广度优先 按边数 dijkstra 按总权重 javascript python java c c 本机编译 离线练习 campusroutecosts csgraphs csgraphs5"},{id:"stable-work-order",title:"按优先级稳定整理工单",description:"保留同优先级工单的到达顺序，并对照插入排序与归并排序的轨迹。",href:"#/code/stable-work-order",topic:"algorithms",stage:"algorithms",course:{id:"cs-algorithm-design",title:"算法设计与正确性"},chapter:{id:"cs-algorithm-design-divide-and-merge",title:"拆成两半后稳定归并",href:"#/learn/cs-algorithm-design/cs-algorithm-design-divide-and-merge"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"sort",title:"稳定排序",href:"#/algorithm-workbench/sort"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"stable work order 按优先级稳定整理工单 保留同优先级工单的到达顺序 并对照插入排序与归并排序的轨迹 实验室收到一批报修工单 待办列表需要先显示优先级数字较小的工单 优先级相同时 让先到的工单继续排在前面 cs algorithm design 算法设计与正确性 cs algorithm design divide and merge 拆成两半后稳定归并 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 稳定排序 sorting 排序稳定性 比较次数 插入排序 自底向上归并 javascript python java c c 本机编译 离线练习 stableworkorder csalgorithmdesign csalgorithmdesigndivideandmerge"},{id:"knapsack-capacity-limit",title:"为限重工具清单挑选物品",description:"每件工具最多可选一次，用容量状态核对能装下的最大价值。",href:"#/code/knapsack-capacity-limit",topic:"algorithms",stage:"algorithms",course:{id:"cs-algorithm-design",title:"算法设计与正确性"},chapter:{id:"cs-algorithm-design-rolling-capacity",title:"解释容量倒序后再压缩状态",href:"#/learn/cs-algorithm-design/cs-algorithm-design-rolling-capacity"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"knapsack",title:"0/1背包决策",href:"#/experiments/knapsack/from/n-cs-algorithm-design-rolling-capacity"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"knapsack capacity limit 为限重工具清单挑选物品 每件工具最多可选一次 用容量状态核对能装下的最大价值 观测台只能接收总重量不超过容量的工具 实现一个函数 读取设备清单并给出可行组合的最高价值 供装载前检查 cs algorithm design 算法设计与正确性 cs algorithm design rolling capacity 解释容量倒序后再压缩状态 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 0 1 背包决策 javascript python java c c 本机编译 离线练习 knapsackcapacitylimit csalgorithmdesign csalgorithmdesignrollingcapacity 01"},{id:"priority-queue-audit",title:"找出优先队列的第一个失效操作",description:"重放同一组派单操作，用列表验证候选返回值，再检查剩余成员和堆的父子顺序。",href:"#/code/priority-queue-audit",topic:"algorithms",stage:"algorithms",course:{id:"cs-structure-verification",title:"数据结构验收与反例复现"},chapter:{id:"cs-structure-verification-check-heap-steps",title:"分开检查返回值、成员和堆序",href:"#/learn/cs-structure-verification/cs-structure-verification-check-heap-steps"},module:{id:"algorithms",title:"数据结构与算法",href:"#/computer/algorithms"},lab:{id:"priorityQueue",title:"优先队列推演台",href:"#/experiments/priorityQueue/from/n-cs-structure-verification-check-heap-steps"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"priority queue audit 找出优先队列的第一个失效操作 重放同一组派单操作 用列表验证候选返回值 再检查剩余成员和堆的父子顺序 工单派发器换成堆实现后 团队需要逐步验收 编写一个检查函数 返回候选日志中第一个不满足约定的操作 cs structure verification 数据结构验收与反例复现 cs structure verification check heap steps 分开检查返回值 成员和堆序 数据结构与算法 复杂度 数据结构 collections 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 优先队列推演台 priority queue binary heap min heap 二叉堆 最小堆 任务排队 排程 堆顶 入队 出队 上浮 下沉 sift 同优先级 先到先服务 javascript python priorityqueueaudit csstructureverification csstructureverificationcheckheapsteps minheap"},{id:"packet-route-trace",title:"复算 IPv4 分组的逐跳路径",description:"对每台路由器选择最长前缀，核对可用边和 TTL，给出真实经过的节点与停止原因。",href:"#/code/packet-route-trace",topic:"systems",stage:"algorithms",course:{id:"cs-packet-delivery",title:"报文怎样逐跳到达"},chapter:{id:"cs-packet-delivery-hop-by-hop",title:"逐跳核对最长前缀",href:"#/learn/cs-packet-delivery/cs-packet-delivery-hop-by-hop"},module:{id:"networks",title:"计算机网络",href:"#/computer/networks"},lab:{id:"packetRoute",title:"报文逐跳追踪",href:"#/experiments/packetRoute/from/n-cs-packet-delivery-hop-by-hop"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"packet route trace 复算 ipv4 分组的逐跳路径 对每台路由器选择最长前缀 核对可用边和 ttl 给出真实经过的节点与停止原因 为离线拓扑实现一次分组推演 从起点逐跳查表 直到交给目标直连出口 或在某一步无法继续 cs packet delivery 报文怎样逐跳到达 cs packet delivery hop by hop 逐跳核对最长前缀 计算机网络 计算机网络 网络协议 networking 系统与硬件 计算机系统 硬件系统 computer systems hardware 核心算法实作 报文逐跳追踪 逐跳路由 路由追踪 ttl 报文路径 cidr longest prefix 接口 网络 javascript python packetroutetrace cspacketdelivery cspacketdeliveryhopbyhop"},{id:"verify-batch-savepoint",title:"复算批次保存点与回执",description:"逐笔核对库存和唯一回执，按给定策略计算批次执行后的独立验收结果。",href:"#/code/verify-batch-savepoint",topic:"data",stage:"algorithms",course:{id:"cs-db-batch-delivery",title:"用保存点验收批次事务"},chapter:{id:"cs-db-batch-delivery-savepoint",title:"用保存点撤回一笔",href:"#/learn/cs-db-batch-delivery/cs-db-batch-delivery-savepoint"},module:{id:"data",title:"数据库与数据处理",href:"#/computer/data"},lab:{id:"batchSavepoint",title:"保存点与批次",href:"#/experiments/batchSavepoint/from/n-cs-db-batch-delivery-savepoint"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"verify batch savepoint 复算批次保存点与回执 逐笔核对库存和唯一回执 按给定策略计算批次执行后的独立验收结果 为库存批次写一个参照程序 给定初始库存和请求顺序 返回真正提交的回执 余额及外层事务结果 cs db batch delivery 用保存点验收批次事务 cs db batch delivery savepoint 用保存点撤回一笔 数据库与数据处理 数据库 数据管理 sql database 数据与科研 数据方法 科研实验 data research 核心算法实作 保存点与批次 保存点 回执 批次事务 条件扣减 sqlite savepoint rollback to 放弃整批 重复编号 javascript python verifybatchsavepoint csdbbatchdelivery csdbbatchdeliverysavepoint"},{id:"study-service-query",title:"为学习记录服务实现搜索",description:"按任务名筛选学习记录，保留原有顺序并重新累计分钟。",href:"#/code/study-service-query",topic:"development",stage:"algorithms",course:{id:"cs-api-delivery",title:"后端接口与应用部署"},chapter:{id:"cs-api-delivery-contract",title:"从界面动作写出接口契约",href:"#/learn/cs-api-delivery/cs-api-delivery-contract"},module:{id:"deployment",title:"后端接口与应用部署",href:"#/computer/deployment"},lab:null,project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"study service query 为学习记录服务实现搜索 按任务名筛选学习记录 保留原有顺序并重新累计分钟 学习记录服务收到 get api records q 查询词 实现查询背后的纯函数 让前端可以展示匹配记录和合计时长 cs api delivery 后端接口与应用部署 cs api delivery contract 从界面动作写出接口契约 后端接口与应用部署 软件开发 开发技能 软件工程 实际项目 software development 核心算法实作 javascript python java c c 本机编译 离线练习 studyservicequery apirecords csapidelivery csapideliverycontract"},{id:"journal-valid-prefix",title:"恢复有效提交前缀",description:"读取追加日志，验证记录边界、事务顺序和同编号重试，再恢复已经提交的键值。",href:"#/code/journal-valid-prefix",topic:"systems",stage:"algorithms",course:{id:"cs-durable-storage",title:"从追加到可恢复记录"},chapter:{id:"cs-durable-storage-valid-prefix",title:"从有效提交前缀恢复状态",href:"#/learn/cs-durable-storage/cs-durable-storage-valid-prefix"},module:{id:"systems-advanced",title:"并发、存储与分布式",href:"#/computer/systems-advanced"},lab:{id:"journalCommit",title:"事务日志与中断恢复",href:"#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"journal valid prefix 恢复有效提交前缀 读取追加日志 验证记录边界 事务顺序和同编号重试 再恢复已经提交的键值 实现一个重启后的应用日志恢复器 从 initial 开始扫描持久日志 保留每次首次完整提交的结果 并报告在哪一步停止 cs durable storage 从追加到可恢复记录 cs durable storage valid prefix 从有效提交前缀恢复状态 并发 存储与分布式 分布式 并行 分布式系统 distributed systems 系统与硬件 计算机系统 硬件系统 computer systems hardware 核心算法实作 事务日志与中断恢复 application journal commit wal 日志恢复 日志前缀 应用事务 提交 持久化 日志回放 断点恢复 截断 幂等 javascript python journalvalidprefix csdurablestorage csdurablestoragevalidprefix"},{id:"affine-transform-replay",title:"重放点与方向的二维变换",description:"按照指定顺序缩放、旋转和平移，对照点与方向在每一步的坐标。",href:"#/code/affine-transform-replay",topic:"graphics",stage:"algorithms",course:{id:"cs-graphics",title:"计算机图形学基础"},chapter:{id:"cs-graphics-homogeneous-transforms",title:"用齐次坐标组合缩放、旋转和平移",href:"#/learn/cs-graphics/cs-graphics-homogeneous-transforms"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"affine2D",title:"二维仿射变换回放",href:"#/experiments/affine2D/from/n-cs-graphics-homogeneous-transforms"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"affine transform replay 重放点与方向的二维变换 按照指定顺序缩放 旋转和平移 对照点与方向在每一步的坐标 展览编辑器要通过三个动作移动展签的顶点和它的方向 编写一个函数记录两个坐标在每一步的变化 帮助编辑器找出动作顺序导致差异的位置 cs graphics 计算机图形学基础 cs graphics homogeneous transforms 用齐次坐标组合缩放 旋转和平移 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 二维仿射变换回放 affine 仿射 齐次坐标 旋转 缩放 平移 矩阵 顺序 javascript python java c c 本机编译 离线练习 affinetransformreplay csgraphics csgraphicshomogeneoustransforms"},{id:"camera-grid-projection",title:"用代码算出三维模型在屏幕上的落点",description:"把相机坐标投到二维网格。比较透视深度、正交比例和屏外落点。",href:"#/code/camera-grid-projection",topic:"graphics",stage:"algorithms",course:{id:"cs-graphics",title:"计算机图形学基础"},chapter:{id:"cs-graphics-projection",title:"用透视除法得到像平面位置",href:"#/learn/cs-graphics/cs-graphics-projection"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"spatial-computing",title:"空间计算实验室",href:"#/spatial-computing"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"camera grid projection 用代码算出三维模型在屏幕上的落点 把相机坐标投到二维网格 比较透视深度 正交比例和屏外落点 为拾迹的空间计算实验写一个投影核对函数 给定相机坐标与视口条件 依次算出每个顶点的二维网格落点 把同组数据带回实验查看图形与读数 cs graphics 计算机图形学基础 cs graphics projection 用透视除法得到像平面位置 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 空间计算实验室 javascript python java c c 本机编译 离线练习 cameragridprojection csgraphics csgraphicsprojection"},{id:"near-plane-clip",title:"裁剪跨越近面的三角形",description:"沿边求与近面的交点，保留精确坐标，再投影并拆成可光栅化的三角形。",href:"#/code/near-plane-clip",topic:"graphics",stage:"algorithms",course:{id:"cs-graphics",title:"计算机图形学基础"},chapter:{id:"cs-graphics-near-clipping",title:"在透视除法前裁剪三角形",href:"#/learn/cs-graphics/cs-graphics-near-clipping"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"nearClipping",title:"近裁剪平面",href:"#/experiments/nearClipping"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"near plane clip 裁剪跨越近面的三角形 沿边求与近面的交点 保留精确坐标 再投影并拆成可光栅化的三角形 相机前的一块三角面跨过了近裁剪面 编写函数 沿三条边找交点 保留深度满足 z near 的点 再算它们的投影坐标 沿输出多边形的边序生成三角形供下一阶段使用 cs graphics 计算机图形学基础 cs graphics near clipping 在透视除法前裁剪三角形 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 近裁剪平面 near clipping clip plane frustum perspective divide 近裁剪 近面裁剪 裁剪平面 正深度 视锥 线段插值 边与平面求交 透视除法 三角形扇分 javascript python java c c 本机编译 离线练习 nearplaneclip csgraphics csgraphicsnearclipping"},{id:"depth-buffer-replay",title:"逐像素比较深度并决定遮挡",description:"重放软件渲染器的片元序列，对照最终颜色、深度和每次写入的结果。",href:"#/code/depth-buffer-replay",topic:"graphics",stage:"algorithms",course:{id:"cs-graphics",title:"计算机图形学基础"},chapter:{id:"cs-graphics-depth-and-color",title:"用深度和线性颜色合成画面",href:"#/learn/cs-graphics/cs-graphics-depth-and-color"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"depthBuffer",title:"三维遮挡实验台",href:"#/experiments/depthBuffer"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"depth buffer replay 逐像素比较深度并决定遮挡 重放软件渲染器的片元序列 对照最终颜色 深度和每次写入的结果 场景里的两块不透明表面覆盖了相同的像素 为软件渲染器写一个深度缓冲复算函数 按绘制顺序判断哪个片元能改变画面 cs graphics 计算机图形学基础 cs graphics depth and color 用深度和线性颜色合成画面 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 三维遮挡实验台 depth buffer z buffer 深度缓冲 深度测试 三维遮挡 绘制顺序 片元 等深 光栅化 可见性 正交相机 javascript python java c c 本机编译 离线练习 depthbufferreplay csgraphics csgraphicsdepthandcolor zbuffer"},{id:"diffuse-lighting",title:"从表面法向算出漫反射颜色",description:"归一化法向与光线方向，计算线性 RGB，再编码为屏幕颜色。",href:"#/code/diffuse-lighting",topic:"graphics",stage:"algorithms",course:{id:"cs-graphics",title:"计算机图形学基础"},chapter:{id:"cs-graphics-diffuse-lighting",title:"三维光照与线性亮度",href:"#/learn/cs-graphics/cs-graphics-diffuse-lighting"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"diffuseLighting",title:"三维光照实验台",href:"#/experiments/diffuseLighting"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"diffuse lighting 从表面法向算出漫反射颜色 归一化法向与光线方向 计算线性 rgb 再编码为屏幕颜色 为简化的软件渲染器编写墙面着色函数 给定一块平面的法向 指向光源的方向 材质底色和光强系数 算出漫反射后的颜色 cs graphics 计算机图形学基础 cs graphics diffuse lighting 三维光照与线性亮度 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 三维光照实验台 lambert diffuse lighting lambertian 漫反射 朗伯 光源 法线 点积 余弦 线性光量 srgb 三维光照 javascript python java c c 本机编译 离线练习 diffuselighting csgraphics csgraphicsdiffuselighting"},{id:"perspective-uv-sample",title:"复算透视 UV 与纹素坐标",description:"把三角形的屏幕权重和裁剪 w 变成正确的纹理坐标，查出最近读取的纹素。",href:"#/code/perspective-uv-sample",topic:"graphics",stage:"algorithms",course:{id:"cs-texture-mapping",title:"从投影到纹理"},chapter:{id:"cs-texture-mapping-perspective-interpolation",title:"用裁剪空间 w 修正纹理坐标",href:"#/learn/cs-texture-mapping/cs-texture-mapping-perspective-interpolation"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"perspectiveUv",title:"透视纹理插值",href:"#/experiments/perspectiveUv/from/n-cs-texture-mapping-perspective-interpolation"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"perspective uv sample 复算透视 uv 与纹素坐标 把三角形的屏幕权重和裁剪 w 变成正确的纹理坐标 查出最近读取的纹素 渲染工作台在选中的屏幕探针上显示两种插值 实现一个小函数 让同伴按相同顶点数据独立复算屏幕线性 uv 透视修正 uv 和最近纹素的编号 cs texture mapping 从投影到纹理 cs texture mapping perspective interpolation 用裁剪空间 w 修正纹理坐标 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 核心算法实作 透视纹理插值 perspective correct uv 透视纹理 纹理映射 重心权重 仿射 插值 纹素 采样 javascript python perspectiveuvsample cstexturemapping cstexturemappingperspectiveinterpolation"},{id:"gradient-backtrack-step",title:"用回溯准则接受一次梯度更新",description:"固定起点和梯度，比较实际目标值与预计降幅，记录被拒绝的步长和最终结果。",href:"#/code/gradient-backtrack-step",topic:"data",stage:"algorithms",course:{id:"math-gradient-methods",title:"梯度、步长与收敛检查"},chapter:{id:"math-gradient-methods-backtracking",title:"比较候选步长并在降幅不足时回退",href:"#/learn/math-gradient-methods/math-gradient-methods-backtracking"},module:{id:"scientific-computing",title:"数值计算与科学计算",href:"#/computer/scientific-computing"},lab:{id:"gradientBacktrack",title:"步长回溯实验台",href:"#/experiments/gradientBacktrack/from/n-math-gradient-methods-backtracking"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"gradient backtrack step 用回溯准则接受一次梯度更新 固定起点和梯度 比较实际目标值与预计降幅 记录被拒绝的步长和最终结果 实现一次梯度下降的回溯搜索 优化器需要返回首个可用步长以及下一点 方便同伴从同一个起点重放全部试探 math gradient methods 梯度 步长与收敛检查 math gradient methods backtracking 比较候选步长并在降幅不足时回退 数值计算与科学计算 数据与科研 数据方法 科研实验 data research 核心算法实作 步长回溯实验台 armijo line search gradient descent 梯度下降 回溯线搜索 学习率 步长 充分下降 二元优化 曲率 javascript python gradientbacktrackstep mathgradientmethods mathgradientmethodsbacktracking"},{id:"reconcile-cohort-groups",title:"复算看板的分组人数与总体",description:"按入组日固定名单，对每人每组去重，再独立核对总体、交集和结果未知。",href:"#/code/reconcile-cohort-groups",topic:"data",stage:"algorithms",course:{id:"data-cohort-metrics",title:"分组指标与看板验收"},chapter:{id:"data-cohort-metrics-reconcile-and-deliver",title:"独立复算总体与报表交集",href:"#/learn/data-cohort-metrics/data-cohort-metrics-reconcile-and-deliver"},module:{id:"data-engineering",title:"数据工程与可复现管道",href:"#/computer/data-engineering"},lab:{id:"sqlWorkbench",title:"SQL 查询实作台",href:"#/experiments/sqlWorkbench/from/n-data-cohort-metrics-reconcile-and-deliver"},project:{id:"dashboard",title:"让一张数据看板经得起核对",href:"#/project/dashboard"},languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"reconcile cohort groups 复算看板的分组人数与总体 按入组日固定名单 对每人每组去重 再独立核对总体 交集和结果未知 学习看板支持同时参加网页与数据两个方向 写一个报表函数 核对分组和总体人数 使重复标签 缺失结果或窗口边界都不会悄悄改变比例的分母 data cohort metrics 分组指标与看板验收 data cohort metrics reconcile and deliver 独立复算总体与报表交集 数据工程与可复现管道 数据与科研 数据方法 科研实验 data research 核心算法实作 sql 查询实作台 让一张数据看板经得起核对 sql sqlite wasm 数据库 查询 筛选 排序 select where order by join 内连接 左连接 left join 空值 null 重复匹配 count 分组汇总 group by having 执行计划 explain query plan scan search 索引 报表 javascript python reconcilecohortgroups datacohortmetrics datacohortmetricsreconcileanddeliver"},{id:"astar-reopen",title:"重开结点会改变 A* 的路线代价吗？",description:"在校园巡检图上运行两次 A*，比较永久关闭与允许重开的代价，记录重开次数。",href:"#/code/astar-reopen",topic:"algorithms",stage:"algorithms",course:{id:"cs-ai-foundations",title:"人工智能基础"},chapter:{id:"cs-ai-foundations-heuristic-search",title:"估计余程与 A* 搜索",href:"#/learn/cs-ai-foundations/cs-ai-foundations-heuristic-search"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"astar",title:"A* 寻路：重新展开结点",href:"#/algorithm-workbench/astar"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"astar reopen 重开结点会改变 astar 的路线代价吗 在校园巡检图上运行两次 astar 比较永久关闭与允许重开的代价 记录重开次数 巡检车从 s 出发寻找 g 校园地图只有四条有向边 s a 代价 3 s b 代价 1 b a 代价 1 a g 代价 3 终点通道关闭时删去 a g 分别运行永久关闭和允许重开两种策略 核对各自实际返回的代价 cs ai foundations 人工智能基础 cs ai foundations heuristic search 估计余程与 astar 搜索 人工智能与机器学习 人工智能 机器学习 ai machine learning 算法与数据结构 算法设计 数据结构 algorithms data structures 核心算法实作 astar 寻路 重新展开结点 a 星 a star astar 启发式 重新打开 重开节点 图论 图搜索 graph heuristic 永久关闭 允许重开 javascript python java c c 本机编译 离线练习 astarreopen csaifoundations csaifoundationsheuristicsearch"},{id:"kmeans-iteration",title:"给传感器读数分组并更新质心",description:"实现 K-means 的一轮分配与更新，核对等距、空簇与坐标舍入。",href:"#/code/kmeans-iteration",topic:"data",stage:"algorithms",course:{id:"data-clustering",title:"相似性与聚类"},chapter:{id:"clustering-kmeans",title:"分配与更新中心",href:"#/learn/data-clustering/clustering-kmeans"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"kmeans",title:"聚类质心推演",href:"#/experiments/kmeans/from/x-clustering-kmeans"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"kmeans iteration 给传感器读数分组并更新质心 实现 k means 的一轮分配与更新 核对等距 空簇与坐标舍入 实验室记录同一标尺上的两项传感器读数 每条记录对应一个二维点 编写函数完成一次分组 用各组均值更新质心 供巡检界面标记和比较 data clustering 相似性与聚类 clustering kmeans 分配与更新中心 人工智能与机器学习 人工智能 机器学习 ai machine learning 数据与科研 数据方法 科研实验 data research 核心算法实作 聚类质心推演 k means kmeans 无监督学习 聚类迭代 最近质心 簇内平方和 sse 初始质心 分配 更新 空簇 javascript python kmeansiteration kmeans dataclustering clusteringkmeans kmeans"},{id:"quantize-sensor-reading",title:"编码带饱和标志的定点读数",description:"用整数商和余数精确区分中点，检查定点编码和饱和状态。",href:"#/code/quantize-sensor-reading",topic:"systems",stage:"systems",course:{id:"cs-machine-numbers",title:"机器整数与定点表示"},chapter:{id:"cs-machine-numbers-sensor-record-case",title:"给采样记录写定点接口和验收表",href:"#/learn/cs-machine-numbers/cs-machine-numbers-sensor-record-case"},module:{id:"hardware",title:"数字电路与计算机组成",href:"#/computer/hardware"},lab:{id:"embeddedSampling",title:"采样、量化与缓存",href:"#/experiments/embeddedSampling/from/n-cs-machine-numbers-sensor-record-case"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"quantize sensor reading 编码带饱和标志的定点读数 用整数商和余数精确区分中点 检查定点编码和饱和状态 观测台按指定字长保存经过校正的传感器偏移 将一个有理数按二进制定点格式编码 先取最近的整数档位 中点取偶 再把超界整数夹到补码范围 cs machine numbers 机器整数与定点表示 cs machine numbers sensor record case 给采样记录写定点接口和验收表 数字电路与计算机组成 计算机组成 数字电路 定点 补码 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 采样 量化与缓存 javascript python quantizesensorreading csmachinenumbers csmachinenumberssensorrecordcase"},{id:"audit-cpu-pipeline",title:"核对五级流水线",description:"逐拍推进五级流水线，分别核对数据停顿、共享端口停顿和实际作废的指令。",href:"#/code/audit-cpu-pipeline",topic:"systems",stage:"systems",course:{id:"cs-architecture",title:"指令与处理器"},chapter:{id:"cs-architecture-5",title:"流水线",href:"#/learn/cs-architecture/cs-architecture-5"},module:{id:"hardware",title:"数字电路与计算机组成",href:"#/computer/hardware"},lab:{id:"pipelineCycle",title:"指令流水线",href:"#/experiments/pipelineCycle"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"audit cpu pipeline 核对五级流水线 逐拍推进五级流水线 分别核对数据停顿 共享端口停顿和实际作废的指令 为处理器实验写一个时序核对程序 给定指令的读写寄存器和分支目标 追踪 if 取指 id 译码 ex 执行 mem 访存 wb 写回 并返回实际退休的指令 cs architecture 指令与处理器 cs architecture 5 流水线 数字电路与计算机组成 计算机组成 数字电路 定点 补码 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 指令流水线 cpu instruction pipeline forwarding cpu 流水线 指令流水线 五级流水线 取指译码 转发 数据冒险 raw 读后即用 load use 端口冲突 分支冲刷 退休 cpi if id ex mem wb javascript python java c c 本机编译 离线练习 auditcpupipeline csarchitecture csarchitecture5 loaduse"},{id:"direct-cache-trace",title:"复算四行缓存的命中与替换",description:"把每个字节地址拆成标签、行索引和偏移，找出重复读取仍然未命中的原因。",href:"#/code/direct-cache-trace",topic:"systems",stage:"systems",course:{id:"cs-memory",title:"内存、分页与局部性"},chapter:{id:"cs-memory-4",title:"局部性",href:"#/learn/cs-memory/cs-memory-4"},module:{id:"systems",title:"操作系统与内存",href:"#/computer/systems"},lab:{id:"cacheAddress",title:"缓存地址分解",href:"#/experiments/cacheAddress/from/n-cs-memory-4"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"direct cache trace 复算四行缓存的命中与替换 把每个字节地址拆成标签 行索引和偏移 找出重复读取仍然未命中的原因 同一份读地址记录在两种缓存行大小下出现了不同的命中次数 实现四行直接映射缓存 逐次核对每条读取是命中 调入还是替换 cs memory 内存 分页与局部性 cs memory 4 局部性 操作系统与内存 操作系统 os 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 缓存地址分解 cpu cache 地址分解 缓存命中 缓存替换 javascript python java c c 本机编译 离线练习 directcachetrace csmemory csmemory4"},{id:"scheduler-log-metrics",title:"从调度日志核算任务用时",description:"从时间片回放计算首次响应时间、周转时间和实际 CPU 用时。",href:"#/code/scheduler-log-metrics",topic:"systems",stage:"systems",course:{id:"cs-os",title:"操作系统原理"},chapter:{id:"cs-os-cpu-scheduling",title:"手算时间片与首次响应",href:"#/learn/cs-os/cs-os-cpu-scheduling"},module:{id:"systems",title:"操作系统与内存",href:"#/computer/systems"},lab:{id:"scheduler",title:"进程调度推演台",href:"#/experiments/scheduler/from/n-cs-os-cpu-scheduling"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"scheduler log metrics 从调度日志核算任务用时 从时间片回放计算首次响应时间 周转时间和实际 cpu 用时 读取单核调度留下的完整日志 核算每个任务从到达到首次运行 从到达到完成 以及实际占用 cpu 的时间 cs os 操作系统原理 cs os cpu scheduling 手算时间片与首次响应 操作系统与内存 操作系统 os 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 进程调度推演台 cpu scheduling 进程调度 事件回放 时间片 轮转 rr fcfs 先来先服务 甘特图 就绪队列 就绪等待 i o io 阻塞 唤醒 首次响应 周转 操作系统 javascript python java c c 本机编译 离线练习 schedulerlogmetrics csos csoscpuscheduling io"},{id:"page-fault-counter",title:"统计 FIFO 页框缺页",description:"模拟虚拟内存页替换，比较不同页框容量的缺页次数与淘汰顺序。",href:"#/code/page-fault-counter",topic:"systems",stage:"systems",course:{id:"cs-os",title:"操作系统原理"},chapter:{id:"cs-os-working-set",title:"从访问序列观察工作集与缺页",href:"#/learn/cs-os/cs-os-working-set"},module:{id:"systems",title:"操作系统与内存",href:"#/computer/systems"},lab:{id:"virtualMemoryTrace",title:"虚拟内存推演台",href:"#/experiments/virtualMemoryTrace/from/n-cs-os-working-set"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"page fault counter 统计 fifo 页框缺页 模拟虚拟内存页替换 比较不同页框容量的缺页次数与淘汰顺序 根据一份依次访问的虚页编号 模拟先进先出 fifo 页替换 统计缺页 并写出每次页框已满时淘汰了哪一页 cs os 操作系统原理 cs os working set 从访问序列观察工作集与缺页 操作系统与内存 操作系统 os 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 虚拟内存推演台 virtual memory tlb 快表 地址转换缓存 页表 缺页 page fault 驻留 页框 局部性 页面置换 页面替换 replacement fifo lru 权限 javascript python java c c 本机编译 离线练习 pagefaultcounter csos csosworkingset"},{id:"report-retries",title:"安排报告发送的重试时间",description:"根据确认和超时生成发送时间线，检查次数上限与停止条件。",href:"#/code/report-retries",topic:"systems",stage:"systems",course:{id:"cs-protocols",title:"网络协议与服务"},chapter:{id:"network-reliability",title:"确认、超时与重传",href:"#/learn/cs-protocols/network-reliability"},module:{id:"networks",title:"计算机网络",href:"#/computer/networks"},lab:{id:"retry",title:"停等协议与重传",href:"#/experiments/retry"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"report retries 安排报告发送的重试时间 根据确认和超时生成发送时间线 检查次数上限与停止条件 学习看板需要把一份报告交给服务 用给定的成功确认与超时记录模拟发送 计算每次尝试开始的时刻 便于说明用户等待了多久 cs protocols 网络协议与服务 network reliability 确认 超时与重传 计算机网络 计算机网络 网络协议 networking 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 停等协议与重传 ack 重传 可靠传输 javascript python reportretries csprotocols networkreliability"},{id:"dns-cache-replay",title:"复算域名切换后的缓存应答",description:"重放两个解析器的查询记录，判断何时仍返回旧地址、何时获取新地址。",href:"#/code/dns-cache-replay",topic:"systems",stage:"systems",course:{id:"cs-protocols",title:"网络协议与服务"},chapter:{id:"network-dns-cutover",title:"提前降 TTL，再切换站点地址",href:"#/learn/cs-protocols/network-dns-cutover"},module:{id:"networks",title:"计算机网络",href:"#/computer/networks"},lab:{id:"dnsCache",title:"DNS 缓存回放台",href:"#/experiments/dnsCache"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"dns cache replay 复算域名切换后的缓存应答 重放两个解析器的查询记录 判断何时仍返回旧地址 何时获取新地址 网站迁移后 有人先看到新地址 有人仍得到旧地址 根据给定的权威记录和查询顺序 复算每次返回的地址 来源和剩余 ttl cs protocols 网络协议与服务 network dns cutover 提前降 ttl 再切换站点地址 计算机网络 计算机网络 网络协议 networking 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 dns 缓存回放台 dns ttl 域名解析 dns 缓存 正向缓存 权威记录 递归解析 站点迁移 发布 切换地址 旧地址 a 记录 javascript python dnscachereplay csprotocols networkdnscutover"},{id:"snapshot-visible-value",title:"计算快照可见的版本",description:"从已提交的版本历史中求每个事务快照可见的版本和值。",href:"#/code/snapshot-visible-value",topic:"data",stage:"systems",course:{id:"cs-database",title:"数据管理"},chapter:{id:"database-transaction",title:"让相关修改一起完成",href:"#/learn/cs-database/database-transaction"},module:{id:"data",title:"数据库与数据处理",href:"#/computer/data"},lab:{id:"transactionReplay",title:"事务并发推演台",href:"#/experiments/transactionReplay/from/k-database-transaction"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"snapshot visible value 计算快照可见的版本 从已提交的版本历史中求每个事务快照可见的版本和值 两个会话在不同时间读取同一行数据 根据这行已经提交的历史 计算每次读取在各自的快照中能看到哪一个版本 cs database 数据管理 database transaction 让相关修改一起完成 数据库与数据处理 数据库 数据管理 sql database 数据与科研 数据方法 科研实验 data research 系统与工程实作 事务并发推演台 transaction database isolation mvcc snapshot read committed 数据库 事务 并发 隔离 读已提交 不可重复读 固定事务快照 行版本 库存 版本冲突 提交 回滚 写偏斜 写偏差 javascript python snapshotvisiblevalue csdatabase databasetransaction"},{id:"study-service-retry",title:"让重复请求只保存一条记录",description:"用请求键识别重试，分别处理新建、重放、校验失败和键冲突。",href:"#/code/study-service-retry",topic:"development",stage:"systems",course:{id:"cs-api-delivery",title:"后端接口与应用部署"},chapter:{id:"cs-api-delivery-retries",title:"让网络重试保持结果一致",href:"#/learn/cs-api-delivery/cs-api-delivery-retries"},module:{id:"deployment",title:"后端接口与应用部署",href:"#/computer/deployment"},lab:null,project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"study service retry 让重复请求只保存一条记录 用请求键识别重试 分别处理新建 重放 校验失败和键冲突 用户提交学习记录后遇到断网 恢复时会重发同一个 post 为服务实现一批请求的处理逻辑 避免重复发放编号或悄悄覆盖第一次提交 cs api delivery 后端接口与应用部署 cs api delivery retries 让网络重试保持结果一致 后端接口与应用部署 软件开发 开发技能 软件工程 实际项目 software development 系统与工程实作 javascript python java c c 本机编译 离线练习 studyserviceretry csapidelivery csapideliveryretries"},{id:"study-service-release",title:"用冒烟检查判定发布能否通过",description:"验证目标版本的状态码，逐项列出缺失证据和观察到的失败。",href:"#/code/study-service-release",topic:"development",stage:"systems",course:{id:"cs-api-delivery",title:"后端接口与应用部署"},chapter:{id:"cs-api-delivery-release",title:"发布、观察与回退",href:"#/learn/cs-api-delivery/cs-api-delivery-release"},module:{id:"deployment",title:"后端接口与应用部署",href:"#/computer/deployment"},lab:null,project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"study service release 用冒烟检查判定发布能否通过 验证目标版本的状态码 逐项列出缺失证据和观察到的失败 新旧服务实例可能同时返回响应 给学习记录服务添一个验收函数 读入预先约定的冒烟检查和实测日志 告诉同伴哪一项还不能作为发布凭据 cs api delivery 后端接口与应用部署 cs api delivery release 发布 观察与回退 后端接口与应用部署 软件开发 开发技能 软件工程 实际项目 software development 系统与工程实作 javascript python java c c 本机编译 离线练习 studyservicerelease csapidelivery csapideliveryrelease"},{id:"three-way-config-merge",title:"找出配置文件的合并冲突",description:"对照共同版本和两条分支，合并能自动处理的文件，列出需要人工确认的文件。",href:"#/code/three-way-config-merge",topic:"development",stage:"systems",course:{id:"cs-engineering",title:"软件测试与工程实践"},chapter:{id:"testing-branch-merge",title:"读懂分支与三方合并",href:"#/learn/cs-engineering/testing-branch-merge"},module:{id:"engineering",title:"测试、Git 与工程交付",href:"#/computer/engineering"},lab:{id:"gitMerge",title:"版本合并推演台",href:"#/experiments/gitMerge"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"three way config merge 找出配置文件的合并冲突 对照共同版本和两条分支 合并能自动处理的文件 列出需要人工确认的文件 团队分别修改了学习报告的导出配置 实现一个三方比较工具 生成可自动合并的文件清单和冲突清单 供评审者逐项检查 cs engineering 软件测试与工程实践 testing branch merge 读懂分支与三方合并 测试 git 与工程交付 软件工程 版本控制 测试 软件开发 开发技能 软件工程 实际项目 software development 系统与工程实作 版本合并推演台 git branch merge merge base commit 分支 提交图 版本控制 版本管理 三方合并 快进 合并冲突 共同祖先 发布验收 回归测试 javascript python threewayconfigmerge csengineering testingbranchmerge mergebase"},{id:"sensor-log-audit",title:"核对传感器日志中的掉样与标定值",description:"将时间戳与采样计划对齐，处理重复行，给保留的 ADC 码换算毫伏。",href:"#/code/sensor-log-audit",topic:"systems",stage:"systems",course:{id:"cs-embedded",title:"嵌入式系统基础"},chapter:{id:"cs-embedded-greenhouse-logger-case",title:"综合案例：核对植物箱光照记录",href:"#/learn/cs-embedded/cs-embedded-greenhouse-logger-case"},module:{id:"embedded",title:"嵌入式与传感器",href:"#/computer/embedded"},lab:null,project:{id:"studio-sensor",title:"传感器记录实作",href:"#/computer-studio/project/sensor"},languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"sensor log audit 核对传感器日志中的掉样与标定值 将时间戳与采样计划对齐 处理重复行 给保留的 adc 码换算毫伏 温室记录器应定时采样 实际日志却有缺行 时间偏差和重复 按采样计划审核原始记录 指出未收到样本的时刻 并为有效读数复算电压 cs embedded 嵌入式系统基础 cs embedded greenhouse logger case 综合案例 核对植物箱光照记录 嵌入式与传感器 嵌入式 硬件 adc 传感器 采样 标定 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 传感器记录实作 javascript python sensorlogaudit csembedded csembeddedgreenhouseloggercase"},{id:"report-save-recovery",title:"复算报告落盘与中断恢复",description:"逐步比较直接覆盖与同目录替换，核对读者所见、重启后可能保留的内容和确认时机。",href:"#/code/report-save-recovery",topic:"systems",stage:"systems",course:{id:"cs-file-systems",title:"文件系统与存储可靠性"},chapter:{id:"cs-file-systems-cache-and-flush",title:"区分调用完成与持久化完成",href:"#/learn/cs-file-systems/cs-file-systems-cache-and-flush"},module:{id:"systems-advanced",title:"并发、存储与分布式",href:"#/computer/systems-advanced"},lab:{id:"reportSave",title:"采集报告的可靠保存",href:"#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"report save recovery 复算报告落盘与中断恢复 逐步比较直接覆盖与同目录替换 核对读者所见 重启后可能保留的内容和确认时机 一份已可靠保存的旧报告等待更新 请重放指定的写入方法 在给定步骤之后模拟中断 输出中断前以正式文件名读取的版本 重启后的候选结果 以及新报告是否已具备确认条件 程序是否已返回成功 cs file systems 文件系统与存储可靠性 cs file systems cache and flush 区分调用完成与持久化完成 并发 存储与分布式 分布式 并行 分布式系统 distributed systems 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 采集报告的可靠保存 report save fsync rename crash consistency atomic replace 文件系统 写回 持久化 文件同步 目录同步 临时文件 原子替换 覆盖写入 崩溃恢复 掉电恢复 采集报告 javascript python java c c 本机编译 离线练习 reportsaverecovery csfilesystems csfilesystemscacheandflush"},{id:"bounded-buffer-wakeup",title:"复算缓冲区的等待与唤醒",description:"逐步推进生产者和消费者，核对持锁、通知、醒后重检与空取或满写。",href:"#/code/bounded-buffer-wakeup",topic:"systems",stage:"systems",course:{id:"cs-concurrent",title:"并发与分布式系统"},chapter:{id:"cs-concurrent-bounded-buffer",title:"有界缓冲区：唤醒后为什么要重查条件",href:"#/learn/cs-concurrent/cs-concurrent-bounded-buffer"},module:{id:"systems-advanced",title:"并发、存储与分布式",href:"#/computer/systems-advanced"},lab:{id:"boundedBuffer",title:"唤醒后再检查",href:"#/experiments/boundedBuffer"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"bounded buffer wakeup 复算缓冲区的等待与唤醒 逐步推进生产者和消费者 核对持锁 通知 醒后重检与空取或满写 为有界缓冲区编写调度复算函数 按时间表推进两个消费者和两个生产者 比较醒后用 while 重检与用 if 只初检的结果 cs concurrent 并发与分布式系统 cs concurrent bounded buffer 有界缓冲区 唤醒后为什么要重查条件 并发 存储与分布式 分布式 并行 分布式系统 distributed systems 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 唤醒后再检查 bounded buffer producer consumer condition variable pthread cond wait mesa 有界缓冲区 生产者消费者 条件等待 条件变量 唤醒重检 广播 重新持锁 互斥 非空 未满 空取 满写 while if javascript python java c c 本机编译 离线练习 boundedbufferwakeup csconcurrent csconcurrentboundedbuffer pthreadcondwait"},{id:"parallel-reduction-rounds",title:"复算分区汇总的归约排程",description:"保留每层的中间和，用有限的工人核对轮数与空闲槽。",href:"#/code/parallel-reduction-rounds",topic:"systems",stage:"systems",course:{id:"cs-parallel",title:"并行计算与性能"},chapter:{id:"cs-parallel-worker-utilization",title:"用空闲槽解释排程变化",href:"#/learn/cs-parallel/cs-parallel-worker-utilization"},module:{id:"systems-advanced",title:"并发、存储与分布式",href:"#/computer/systems-advanced"},lab:{id:"parallelReduction",title:"并行树归约",href:"#/experiments/parallelReduction/from/n-cs-parallel-worker-utilization"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"parallel reduction rounds 复算分区汇总的归约排程 保留每层的中间和 用有限的工人核对轮数与空闲槽 巡检服务按分区提交整数计数 漏报时可能只收到奇数项 写一个排程复核函数 让同伴可以逐层核对所有分区是否都进入总和 cs parallel 并行计算与性能 cs parallel worker utilization 用空闲槽解释排程变化 并发 存储与分布式 分布式 并行 分布式系统 distributed systems 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 并行树归约 javascript python parallelreductionrounds csparallel csparallelworkerutilization"},{id:"replica-read-replay",title:"从应用版本选择可读副本",description:"逐条处理提交、应用和上下线事件，核对读取、等待与不可用。",href:"#/code/replica-read-replay",topic:"systems",stage:"systems",course:{id:"cs-distributed",title:"分布式存储与一致性"},chapter:{id:"cs-distributed-read-guarantees",title:"为不同业务选择读保证",href:"#/learn/cs-distributed/cs-distributed-read-guarantees"},module:{id:"systems-advanced",title:"并发、存储与分布式",href:"#/computer/systems-advanced"},lab:{id:"replicaRead",title:"副本读取回放台",href:"#/experiments/replicaRead"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"replica read replay 从应用版本选择可读副本 逐条处理提交 应用和上下线事件 核对读取 等待与不可用 器材借用成功后 前台根据所选策略读取同一分区的状态 重放事件日志 为每次查询记录可读副本和它已应用的版本 必要时明确返回等待或不可用 cs distributed 分布式存储与一致性 cs distributed read guarantees 为不同业务选择读保证 并发 存储与分布式 分布式 并行 分布式系统 distributed systems 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 副本读取回放台 分布式 副本读取 会话一致性 会话保证 读己之写 单调读 陈旧读 提交 应用进度 读取下限 离线 故障回放 read your writes monotonic reads replica javascript python replicareadreplay csdistributed csdistributedreadguarantees readyourwrites"},{id:"expression-stack-machine",title:"执行表达式栈指令",description:"实现表达式栈机，执行编译后的中间表示，核对栈顶、取值顺序和有限算术结果。",href:"#/code/expression-stack-machine",topic:"systems",stage:"systems",course:{id:"cs-compilers",title:"从源码到执行"},chapter:{id:"cs-compilers-4",title:"中间表示",href:"#/learn/cs-compilers/cs-compilers-4"},module:{id:"theory",title:"程序语言、编译与计算理论",href:"#/computer/theory"},lab:{id:"compilerTrace",title:"表达式编译推演台",href:"#/experiments/compilerTrace/from/n-cs-compilers-4"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"expression stack machine 执行表达式栈指令 实现表达式栈机 执行编译后的中间表示 核对栈顶 取值顺序和有限算术结果 编译器已经把表达式转成栈指令 请从空栈开始 依次执行指令并返回最终结果 用分支分派每种操作 用栈保存中间值 cs compilers 从源码到执行 cs compilers 4 中间表示 程序语言 编译与计算理论 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 表达式编译推演台 compiler lexer tokenizer parser ast 编译器 词法分析 语法分析 抽象语法树 源码 记号 中间表示 ir 栈指令 操作数栈 常量折叠 语义保持 javascript python expressionstackmachine cscompilers cscompilers4"},{id:"cable-echo-check",title:"复算传感器电缆的回波与接收验收",description:"用同一份双端记录计算反射点距离，分别检查回波和接收门槛。",href:"#/code/cable-echo-check",topic:"systems",stage:"systems",course:{id:"physics-transmission-lines",title:"电磁波与传输"},chapter:{id:"physics-transmission-lines-sensor-cable-check",title:"综合案例：验收一段传感器电缆",href:"#/learn/physics-transmission-lines/physics-transmission-lines-sensor-cable-check"},module:{id:"embedded",title:"嵌入式与传感器",href:"#/computer/embedded"},lab:{id:"cableEcho",title:"电缆回波推演",href:"#/experiments/cableEcho/from/n-physics-transmission-lines-sensor-cable-check"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"cable echo check 复算传感器电缆的回波与接收验收 用同一份双端记录计算反射点距离 分别检查回波和接收门槛 为传感器线缆的台架测试编写记录审核函数 近端已经识别出入射和首个回波 远端已取得峰值 输出名义距离和只考虑速度变化的距离范围 并给出两个独立的验收判断 physics transmission lines 电磁波与传输 physics transmission lines sensor cable check 综合案例 验收一段传感器电缆 嵌入式与传感器 嵌入式 硬件 adc 传感器 采样 标定 系统与硬件 计算机系统 硬件系统 computer systems hardware 系统与工程实作 电缆回波推演 tdr 时域反射 传输线 电缆 同轴 线缆 回波 开路 短路 端接 匹配 反射系数 示波器 电压 时延 线速 gpio 传感器验收 javascript python cableechocheck physicstransmissionlines physicstransmissionlinessensorcablecheck"},{id:"topic-report",title:"交付可核对的分主题学习报告",description:"按指定阈值分组计数与汇总，让报告每一层都能独立核对。",href:"#/code/topic-report",topic:"development",stage:"research",course:{id:"cs-cli-project",title:"命令行程序与数据实作"},chapter:{id:"cs-cli-project-aggregate",title:"用纯函数完成筛选与分组",href:"#/learn/cs-cli-project/cs-cli-project-aggregate"},module:{id:"programming",title:"编程基础",href:"#/computer/programming"},lab:null,project:{id:"dashboard",title:"让一张数据看板经得起核对",href:"#/project/dashboard"},languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"topic report 交付可核对的分主题学习报告 按指定阈值分组计数与汇总 让报告每一层都能独立核对 为学习看板实现统计函数 先筛掉低于最低用时的记录 用同一个筛选结果计算保留数 总用时和每个主题的小计 cs cli project 命令行程序与数据实作 cs cli project aggregate 用纯函数完成筛选与分组 编程基础 软件开发 开发技能 软件工程 实际项目 software development 研究与验证 让一张数据看板经得起核对 javascript python topicreport cscliproject cscliprojectaggregate"},{id:"replay-pickup-deadline",title:"用记录时钟复跑图书取书预约",description:"只依据输入时间推进预约，核对截止毫秒与同刻事件的次序。",href:"#/code/replay-pickup-deadline",topic:"development",stage:"research",course:{id:"cs-software-design",title:"软件设计与状态约束"},chapter:{id:"cs-software-design-workflow-verification",title:"从转移表取样生成验收轨迹",href:"#/learn/cs-software-design/cs-software-design-workflow-verification"},module:{id:"development",title:"网页、接口与应用开发",href:"#/computer/development"},lab:{id:"stateWorkflow",title:"借阅状态与约束检查",href:"#/experiments/stateWorkflow/from/n-cs-software-design-workflow-verification"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"replay pickup deadline 用记录时钟复跑图书取书预约 只依据输入时间推进预约 核对截止毫秒与同刻事件的次序 为图书馆写一个预约回放函数 书已为一名读者保留 可在截止前取书或取消 在任一事件到达时先检查是否已经到期 再处理当前动作 每步记录新状态 供验收和复跑 cs software design 软件设计与状态约束 cs software design workflow verification 从转移表取样生成验收轨迹 网页 接口与应用开发 软件开发 开发技能 软件工程 实际项目 software development 研究与验证 借阅状态与约束检查 状态机 fsm 流程设计 事务 javascript python replaypickupdeadline cssoftwaredesign cssoftwaredesignworkflowverification"},{id:"first-replay-divergence",title:"定位两条预约轨迹的首次偏离",description:"找出参考与候选在第几条事件后开始分歧，保留缺失和多余步骤。",href:"#/code/first-replay-divergence",topic:"development",stage:"research",course:{id:"cs-engineering",title:"软件测试与工程实践"},chapter:{id:"testing-reproduction",title:"让问题可以被别人复现",href:"#/learn/cs-engineering/testing-reproduction"},module:{id:"engineering",title:"测试、Git 与工程交付",href:"#/computer/engineering"},lab:null,project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"first replay divergence 定位两条预约轨迹的首次偏离 找出参考与候选在第几条事件后开始分歧 保留缺失和多余步骤 候选实现也许在中途到期过晚 却与参考实现得到相同的最终状态 编写轨迹对照函数 输出两份记录的第一次不同 便于开发者直接回到那条事件 cs engineering 软件测试与工程实践 testing reproduction 让问题可以被别人复现 测试 git 与工程交付 软件工程 版本控制 测试 软件开发 开发技能 软件工程 实际项目 software development 研究与验证 javascript python firstreplaydivergence csengineering testingreproduction"},{id:"raster-coverage-audit",title:"用代码核对像素覆盖与重复绘制",description:"逐格对齐参照掩码和三角形归属记录，分开统计位置差异和重复归属。",href:"#/code/raster-coverage-audit",topic:"graphics",stage:"research",course:{id:"cs-graphics-evaluation",title:"图形算法的质量与性能评估"},chapter:{id:"cs-graphics-evaluation-coverage-audit",title:"用参照掩码找漏画、多画与重复",href:"#/learn/cs-graphics-evaluation/cs-graphics-evaluation-coverage-audit"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"triangleRaster",title:"三角网格与像素归属",href:"#/experiments/triangleRaster/from/n-cs-graphics-evaluation-coverage-audit"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"raster coverage audit 用代码核对像素覆盖与重复绘制 逐格对齐参照掩码和三角形归属记录 分开统计位置差异和重复归属 为拾迹的光栅化实验编写质量检查函数 给定一组像素的预期覆盖状态与实际归属次数 输出可以复算交并比的计数 并报告漏画 额外覆盖和重复 cs graphics evaluation 图形算法的质量与性能评估 cs graphics evaluation coverage audit 用参照掩码找漏画 多画与重复 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 研究与验证 三角网格与像素归属 rasterization 栅格化 光栅化 图形渲染 三角形 像素覆盖 javascript python java c c 本机编译 离线练习 rastercoverageaudit csgraphicsevaluation csgraphicsevaluationcoverageaudit"},{id:"filter-reference-audit",title:"定位卷积图框与内部的误差",description:"用独立灰度窗口核对另一个滤波实现，找出第一处差异并按图框与内部累计平方误差。",href:"#/code/filter-reference-audit",topic:"graphics",stage:"research",course:{id:"cs-image-verification",title:"可分离卷积与图像质量验收"},chapter:{id:"cs-image-verification-partitioned-error",title:"分开复算图框与内部的误差",href:"#/learn/cs-image-verification/cs-image-verification-partitioned-error"},module:{id:"graphics",title:"计算机图形学",href:"#/computer/graphics"},lab:{id:"imageConvolution",title:"卷积窗口与像素",href:"#/experiments/imageConvolution/from/n-cs-image-verification-partitioned-error"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"filter reference audit 定位卷积图框与内部的误差 用独立灰度窗口核对另一个滤波实现 找出第一处差异并按图框与内部累计平方误差 实现图像滤波测试工具 为每个坐标重新计算期望分子 核对待测程序提供的分子 分别报告图框和内部的差异 cs image verification 可分离卷积与图像质量验收 cs image verification partitioned error 分开复算图框与内部的误差 计算机图形学 空间几何 图形学 渲染 graphics 空间计算与图形 二维 三维 2d 3d 计算机图形学 computer graphics 研究与验证 卷积窗口与像素 javascript python filterreferenceaudit csimageverification csimageverificationpartitionederror"},{id:"pivot-linear-system",title:"带部分主元求解线性方程组",description:"用同一增广矩阵比较消元策略和舍入精度，再用原始方程逐行核对残差。",href:"#/code/pivot-linear-system",topic:"data",stage:"research",course:{id:"math-numerical-linear",title:"数值线性代数入门"},chapter:{id:"math-numerical-linear-pivoted-elimination",title:"用主元和三角矩阵完成直接求解",href:"#/learn/math-numerical-linear/math-numerical-linear-pivoted-elimination"},module:{id:"scientific-computing",title:"数值计算与科学计算",href:"#/computer/scientific-computing"},lab:{id:"gaussianElimination",title:"消元与主元",href:"#/experiments/gaussianElimination"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"pivot linear system 带部分主元求解线性方程组 用同一增广矩阵比较消元策略和舍入精度 再用原始方程逐行核对残差 为数值线性代数实验编写求解函数 逐列选主元并消元 根据工作矩阵判断解的情况 若得到唯一解 回代后用原来的系数与右端核对每一行 math numerical linear 数值线性代数入门 math numerical linear pivoted elimination 用主元和三角矩阵完成直接求解 数值计算与科学计算 数据与科研 数据方法 科研实验 data research 研究与验证 消元与主元 gaussian elimination partial pivoting linear system 高斯消元 部分主元 换行 增广矩阵 消元倍数 回代 方程组 原方程残差 前向误差 有限精度 多解 无解 javascript python java c c 本机编译 离线练习 pivotlinearsystem mathnumericallinear mathnumericallinearpivotedelimination"},{id:"sensor-pca-reconstruction",title:"双传感器主成分重建",description:"用训练点拟合主成分，重建另一个固定观测并核对丢失的信息。",href:"#/code/sensor-pca-reconstruction",topic:"data",stage:"research",course:{id:"data-dimension",title:"多变量分析与降维"},chapter:{id:"data-dimension-reconstruction",title:"用重建误差检查信息损失",href:"#/learn/data-dimension/data-dimension-reconstruction"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"pca",title:"二维主成分",href:"#/experiments/pca/from/n-data-dimension-reconstruction"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"sensor pca reconstruction 双传感器主成分重建 用训练点拟合主成分 重建另一个固定观测并核对丢失的信息 两路传感器的读数可以一起记录 尝试用一个主成分保存合成读数 再与保留两个成分的重建对照 报告训练误差及探针点的损失 data dimension 多变量分析与降维 data dimension reconstruction 用重建误差检查信息损失 人工智能与机器学习 人工智能 机器学习 ai machine learning 数据与科研 数据方法 科研实验 data research 研究与验证 二维主成分 pca principal component covariance 主成分 降维 协方差 特征向量 主轴 中心化 解释方差 重建误差 传感器校准 冻结训练均值 javascript python java c c 本机编译 离线练习 sensorpcareconstruction datadimension datadimensionreconstruction"},{id:"ticket-threshold-audit",title:"核算工单阈值与渠道误判成本",description:"逐条应用给定阈值，汇总整体和各渠道的四类计数与误判成本。",href:"#/code/ticket-threshold-audit",topic:"data",stage:"research",course:{id:"data-evaluation",title:"分类评价与决策阈值"},chapter:{id:"data-evaluation-5",title:"代价与阈值",href:"#/learn/data-evaluation/data-evaluation-5"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"thresholdEvaluation",title:"分类阈值评估台",href:"#/experiments/thresholdEvaluation"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"ticket threshold audit 核算工单阈值与渠道误判成本 逐条应用给定阈值 汇总整体和各渠道的四类计数与误判成本 运维团队用分数判断工单是否紧急 根据给定阈值检查每条工单的预测 汇总网页和邮件两个渠道的误报 漏报与处理成本 data evaluation 分类评价与决策阈值 data evaluation 5 代价与阈值 人工智能与机器学习 人工智能 机器学习 ai machine learning 数据与科研 数据方法 科研实验 data research 研究与验证 分类阈值评估台 classification threshold holdout confusion matrix precision recall 分类评估 阈值选择 分类阈值 代价敏感 独立测试 独立检验 留出验证 分组评估 混淆矩阵 误报 漏报 工单分流 网页 邮件 javascript python ticketthresholdaudit dataevaluation dataevaluation5"},{id:"group-split-audit",title:"核对分组划分与同组泄漏",description:"固定测试记录，核对训练时见过哪些对象、怎样改变预测与正确条数。",href:"#/code/group-split-audit",topic:"data",stage:"research",course:{id:"data-validation",title:"模型选择与持续验证"},chapter:{id:"validation-folds",title:"交叉验证与分组边界",href:"#/learn/data-validation/validation-folds"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"groupedValidation",title:"按对象隔离验证",href:"#/experiments/groupedValidation/from/a-validation-folds"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"},{id:"java",label:"Java"},{id:"c",label:"C"},{id:"cpp",label:"C++"}],search:"group split audit 核对分组划分与同组泄漏 固定测试记录 核对训练时见过哪些对象 怎样改变预测与正确条数 同一台设备可能留下多条记录 如果其中一条用于训练 另一条用于测试 靠记住设备标签也能得到高分 实现一个核对程序 按给定的训练和测试编号复算这条记忆规则 并列出在两边都出现的对象 data validation 模型选择与持续验证 validation folds 交叉验证与分组边界 人工智能与机器学习 人工智能 机器学习 ai machine learning 数据与科研 数据方法 科研实验 data research 研究与验证 按对象隔离验证 grouped validation groupkfold group leakage 分组验证 分组交叉验证 对象隔离 对象泄漏 固定测试集 按记录划分 按对象划分 共享对象 javascript python java c c 本机编译 离线练习 groupsplitaudit datavalidation validationfolds"},{id:"delayed-label-monitor",title:"核对延迟标签与分组误差",description:"按指定观测时刻重放工单监测，分别核对网页和邮件的标签分母及误差阈值。",href:"#/code/delayed-label-monitor",topic:"data",stage:"research",course:{id:"data-model-monitoring",title:"模型上线监测与复验"},chapter:{id:"data-model-monitoring-slice-evidence",title:"按渠道拆开误差、分母与待到量",href:"#/learn/data-model-monitoring/data-model-monitoring-slice-evidence"},module:{id:"ai",title:"人工智能与机器学习",href:"#/computer/ai"},lab:{id:"residualMonitor",title:"残差窗口与运行监测",href:"#/experiments/residualMonitor/from/n-data-model-monitoring-slice-evidence"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"delayed label monitor 核对延迟标签与分组误差 按指定观测时刻重放工单监测 分别核对网页和邮件的标签分母及误差阈值 实现一个上线监测汇总函数 运营同伴会用同一份工单日志回到过去某时刻 核对当时哪些标签已到 哪些组应继续观察 data model monitoring 模型上线监测与复验 data model monitoring slice evidence 按渠道拆开误差 分母与待到量 人工智能与机器学习 人工智能 机器学习 ai machine learning 数据与科研 数据方法 科研实验 data research 研究与验证 残差窗口与运行监测 javascript python delayedlabelmonitor datamodelmonitoring datamodelmonitoringsliceevidence"},{id:"paired-timing",title:"计算同批输入的配对性能差",description:"按输入配对比较基线与新实现，用有符号差值和中位数避免只看最好一次。",href:"#/code/paired-timing",topic:"data",stage:"research",course:{id:"cs-research-methods",title:"计算机研究与实验复现"},chapter:{id:"cs-research-methods-measurement",title:"区分测量噪声与真实差异",href:"#/learn/cs-research-methods/cs-research-methods-measurement"},module:{id:"research",title:"研究设计与实验复现",href:"#/computer/research"},lab:{id:"searchBenchmark",title:"查找性能复现台",href:"#/experiments/searchBenchmark"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"paired timing 计算同批输入的配对性能差 按输入配对比较基线与新实现 用有符号差值和中位数避免只看最好一次 用同一批样本分别运行基线和候选实现 对每个样本计算候选用时减基线用时 并报告方向与中位差 为后续性能复查留下可重算的数据 cs research methods 计算机研究与实验复现 cs research methods measurement 区分测量噪声与真实差异 研究设计与实验复现 数据与科研 数据方法 科研实验 data research 研究与验证 查找性能复现台 benchmark paired timing reproducibility binary search linear search performance 查找基准 查找性能 性能研究 配对计时 性能测量 线性查找 顺序查找 二分查找 首个原下标 随机种子 排序索引 构建成本 查询 原始读数 复现实验 javascript python pairedtiming csresearchmethods csresearchmethodsmeasurement"},{id:"audit-repeatability",title:"复查同版本同种子的重复运行",description:"按版本与种子核对重跑结果，区分可复核、冲突和样本不足。",href:"#/code/audit-repeatability",topic:"data",stage:"research",course:{id:"cs-research-methods",title:"计算机研究与实验复现"},chapter:{id:"cs-research-methods-reproduction",title:"交付同伴能重跑的实验",href:"#/learn/cs-research-methods/cs-research-methods-reproduction"},module:{id:"research",title:"研究设计与实验复现",href:"#/computer/research"},lab:{id:"reproduce",title:"实验复现",href:"#/reproduce"},project:null,languages:[{id:"javascript",label:"JavaScript"},{id:"python",label:"Python"}],search:"audit repeatability 复查同版本同种子的重复运行 按版本与种子核对重跑结果 区分可复核 冲突和样本不足 整理同伴提交的重跑日志 同一实验版本使用同一随机种子时 预期会得到相同的整数结果 找出仍需重跑的输入和结果已经冲突的输入 cs research methods 计算机研究与实验复现 cs research methods reproduction 交付同伴能重跑的实验 研究设计与实验复现 数据与科研 数据方法 科研实验 data research 研究与验证 实验复现 javascript python auditrepeatability csresearchmethods csresearchmethodsreproduction"}];function he(e={}){let{topic:t,stage:n,query:r,language:s}=y(e),a=ce(r),o=r.toLowerCase(),i=["java","c","c++"].includes(o);return de.filter(c=>(t==="all"||c.topic===t)&&(!s||c.languages.some(({id:l})=>l===s))&&(n==="all"||c.stage===n)&&(i?c.languages.some(({label:l})=>l.toLowerCase()===o):a.every(l=>c.search.includes(l))))}var We=["study-minutes","filtered-study-minutes","first-sensor-reading"],Ze=Object.freeze(["array-byte-address","stable-work-order","campus-route-costs","astar-reopen","graph-route-bfs","graph-route-traversal","project-dependency-order","service-queue","stable-dispatch-queue","parcel-hash-index","knapsack-capacity-limit","camera-grid-projection","near-plane-clip","raster-coverage-audit","depth-buffer-replay","diffuse-lighting","affine-transform-replay","device-occupancy-intervals","logic-gate-trace","audit-cpu-pipeline","direct-cache-trace","page-fault-counter","scheduler-log-metrics","bounded-buffer-wakeup","group-split-audit","pivot-linear-system","sensor-pca-reconstruction","report-save-recovery","study-service-query","study-service-retry","study-service-release"]),Mt=Object.freeze([...We,...Ze]),Ct=Object.freeze({java:Object.freeze({source:"Learner.java",adapter:"Judge.java"}),c:Object.freeze({source:"learner.c",adapter:"c-runner.c"}),cpp:Object.freeze({source:"learner.cpp",adapter:"cpp-runner.cpp"})});var Xe=Symbol.for("shiji.coding-session"),{unsavedDrafts:ge,completed:Ye}=globalThis[Xe]??={unsavedDrafts:new Map,completed:new Set},et=new Map(b.map(e=>[e.id,e]));function me(e,t){let n=N(e,t);return ge.has(n)?ge.get(n):T(e,t)}function fe(e,t){return E(me(e.id,t),e.starters[t])}function ve(){return ae(b,me,et)}function A(e){return Object.keys(f).filter(t=>{let n=N(e,t)+":passed";if(Ye.has(n))return!0;try{return globalThis.localStorage.getItem(n)==="1"}catch{return!1}})}var H={title:"搭建学习记录服务",project:"#/computer-studio/project/service",steps:[{id:"study-service-query",label:"实现记录搜索",skill:"筛选列表与计算合计"},{id:"study-service-retry",label:"处理重复提交",skill:"请求校验与幂等重试"},{id:"study-service-release",label:"验证发布结果",skill:"核对目标版本与检查记录"}]};function be(e){let t=H.steps.map((r,s)=>({...r,number:s+1,href:"#/code/"+r.id,passed:A(r.id).length>0})),n=t.findIndex(r=>r.id===e);return{steps:t,count:t.filter(r=>r.passed).length,current:t[n],next:t.find((r,s)=>s>n&&!r.passed)}}var q=new Map(b.map(e=>[e.id,e])),tt=["search","layers","target"],ye={new:"未开始",draft:"进行中",passed:"已完成"},je={javascript:"JS",python:"Python",java:"Java",c:"C",cpp:"C++"},nt={foundation:"home",algorithms:"graph",graphics:"lab",systems:"systems",data:"research",development:"code"};function K(e){return A(e.id).length?"passed":Object.keys(e.starters).some(t=>fe(e,t))?"draft":"new"}function Je(e){let t=e==="passed"?"check":e==="draft"?"clock":void 0;return'<span class="codecat-status" data-progress="'+e+'">'+(t?d(t):"")+ye[e]+"</span>"}function rt(){let e=ve();return e?{href:e.href,label:"继续写代码",description:e.title+" · "+e.languageLabel}:{href:"#/code/study-minutes",label:"写第一段代码",description:q.get("study-minutes").title}}function st(e,t){return'<aside class="codecat-directions" aria-label="编程练习入口"><div class="codecat-side-title">'+d("code")+'编程练习</div><button type="button" data-codecat-jump="results">'+d("table")+'全部编程题</button><button type="button" data-codecat-jump="path">'+d("chart")+"学习记录服务</button>"+R("#/computer-studio/typing",d("notes")+"从键盘开始")+R("#/computer-studio/project/service",d("layers")+"独立项目")+'<a data-codecat-practice href="'+p(t)+'">'+d("book")+'章节练习</a><details class="codecat-topics"'+(e==="all"?"":" open")+'><summary>按知识方向找题</summary><div class="codecat-direction-list" role="group" aria-label="按知识方向筛选">'+P.map(n=>'<button class="codecat-topic" type="button" data-codecat-topic="'+n.id+'" aria-pressed="'+String(n.id===e)+'">'+(n.id==="all"?d("table"):D(n.icon))+p(n.label)+"</button>").join("")+"</div></details></aside>"}function it(){let{steps:e,count:t}=be();return'<section class="codecat-path" data-codecat-practice-path aria-labelledby="codecat-path-title"><header><h2 id="codecat-path-title" tabindex="-1">分步实战 · 学习记录服务</h2><p>'+t+" / "+e.length+" 步完成</p></header><ol>"+e.map(n=>{let r=K(q.get(n.id));return'<li><a href="'+n.href+'" class="codecat-step"><span class="codecat-step-number">'+String(n.number).padStart(2,"0")+'</span><span class="codecat-step-icon">'+d(tt[n.number-1])+"</span><strong>"+p(n.label)+"</strong>"+Je(r)+'<span class="codecat-step-skill">'+p(n.skill)+'</span><span class="codecat-step-level">'+(n.number===1?"基础实作":"进阶实作")+"</span>"+d("arrow","codecat-step-arrow")+"</a></li>"}).join("")+"</ol></section>"}function at(e){return x.map(({id:t,label:n})=>'<option value="'+t+'"'+(t===e?" selected":"")+">"+n+"</option>").join("")}function ot(e){return Object.entries({all:"全部",...je}).map(([t,n])=>'<button type="button" data-codecat-language="'+t+'" aria-pressed="'+(t===(e??"all"))+'" aria-label="'+p(f[t]??"全部语言")+'">'+n+"</button>").join("")}function ct(e){return Object.entries({all:"全部状态",...ye}).map(([t,n])=>'<option value="'+t+'"'+(t===(e??"all")?" selected":"")+">"+n+"</option>").join("")}function V(e,t,n){return'<a href="'+p(e)+'" aria-label="'+p(t+" · "+n)+'" title="'+p(n)+'">'+t+"</a>"}function lt(e,t,n){let r=K(q.get(e.id)),s=r==="draft"?"继续写代码":r==="passed"?"再次练习":"开始写代码",a=e.course.title===e.chapter.title?e.chapter.title:e.course.title+" · "+e.chapter.title,o=[V(e.chapter.href,"配套课程",a),e.lab?V(e.lab.href,"看实验",e.lab.title):"",e.project?V(e.project.href,"项目实作",e.project.title):""].join("");return'<article class="codecat-card'+(e.id===t?" codecat-origin":"")+'" data-codecat-card="'+e.id+'" aria-labelledby="codecat-title-'+e.id+'"><span class="codecat-row-art">'+D(nt[e.topic])+'</span><div class="codecat-card-copy"><h3 id="codecat-title-'+e.id+'">'+p(e.title)+'</h3><p class="codecat-description">'+p(e.description)+'</p><nav aria-label="配套学习入口" class="codecat-links">'+o+'</nav></div><div class="codecat-card-languages">'+e.languages.map(({id:i,label:c})=>'<span data-language="'+i+'" title="'+p(c)+'">'+p(je[i])+"</span>").join("")+'</div><div class="codecat-card-progress">'+Je(r)+'<span class="codecat-stage-label">'+p(x.find(i=>i.id===e.stage).label)+'</span></div><a class="codecat-start" data-codecat-start href="'+e.href+(n?"/language/"+n:"")+'" aria-label="'+p(s+" · "+e.title)+'">'+(r==="draft"?"继续":"练习")+d("arrow")+"</a></article>"}function Q({topic:e,stage:t,query:n,language:r,progress:s}){return e!=="all"||t!=="all"||!!(n||r||s)}function _e(e){let t=he(e);if(e.progress)return t.filter(s=>K(q.get(s.id))===e.progress);if(Q(e))return t;let n=H.steps.map(s=>s.id);return[...n.map(s=>t.find(a=>a.id===s)).filter(Boolean),...t.filter(s=>!n.includes(s.id))]}function we(e,t){return e.length?e.map(n=>lt(n,t.from,t.language)).join(""):'<div class="codecat-empty" data-codecat-empty><p>没有找到符合当前条件的题目。</p><button type="button" data-codecat-reset>查看全部练习</button></div>'}function ke(e,{practiceSource:t}={}){let n=rt(),r=_e(e),s=/^#\/practice(?:\/[\w-]+)*$/u.test(t??"")?t:"#/practice/cs";return'<section class="page codecat-page" data-coding-catalogue>'+st(e.topic,s)+'<div class="codecat-main"><header class="codecat-hero"><div class="codecat-hero-copy"><h1>编程练习</h1><p>从第一题到独立项目</p><a data-codecat-resume href="'+p(n.href)+'" aria-label="'+p(n.label+" · "+n.description)+'">'+n.label+" "+d("arrow")+'</a></div><img class="codecat-hero-art" src="assets/shiji-code-hero.webp" alt="" width="868" height="244" fetchpriority="high"></header>'+it()+'<section class="codecat-results" aria-labelledby="codecat-result-title"><header class="codecat-toolbar"><h2 id="codecat-result-title" class="sr-only" tabindex="-1">编程题库</h2><form class="codecat-search" role="search" aria-label="搜索编程练习"><label>'+d("search")+'<input type="search" id="codecat-query" data-codecat-search value="'+p(e.query)+'" maxlength="'+M+'" autocomplete="off" aria-label="搜题目、课程、实验或关键词" placeholder="搜题目、课程、实验或关键词"></label></form><div class="codecat-language-filters" role="group" aria-label="筛选编程语言">'+ot(e.language)+'</div><div class="codecat-selects"><select id="codecat-stage" data-codecat-stage aria-label="练习阶段">'+at(e.stage)+'</select><select data-codecat-progress aria-label="完成状态">'+ct(e.progress)+'</select></div><p data-codecat-count role="status" aria-live="polite">共 '+r.length+' 道题</p><button type="button" class="codecat-reset" data-codecat-reset'+(Q(e)?"":" hidden")+'>清除筛选</button></header><div class="codecat-cards" data-codecat-results>'+we(r,e)+"</div></section></div></section>"}function Se(e,t,n){let r=new AbortController,s={signal:r.signal},a=u=>e.querySelector(u),o=a(".codecat-search"),i=a("[data-codecat-search]"),c=a("[data-codecat-stage]"),l=a("[data-codecat-progress]"),g=a("[data-codecat-results]"),z=a("#codecat-result-title"),v=a("[data-codecat-count]"),Me=a(".codecat-reset"),Ce=[...e.querySelectorAll("[data-codecat-topic]")],qe=[...e.querySelectorAll("[data-codecat-language]")],h=t,O=!1;function m(u){let _=J({...h,...u,from:null});if(_===J(h))return;h=C(_.split("/").slice(3));let w=_e(h);Ce.forEach(S=>S.setAttribute("aria-pressed",String(S.dataset.codecatTopic===h.topic))),qe.forEach(S=>S.setAttribute("aria-pressed",String(S.dataset.codecatLanguage===(h.language??"all")))),c.value=h.stage,l.value=h.progress??"all";let k="共 "+w.length+" 道题";v.textContent!==k&&(v.textContent=k),Me.hidden=!Q(h),g.innerHTML=we(w,h),n(h)}let $=()=>{i.value="",m({topic:"all",stage:"all",query:"",language:null,progress:null})};function U(u){u.scrollIntoView({block:"start",behavior:"instant"}),u.focus({preventScroll:!0})}return i.addEventListener("compositionstart",()=>{O=!0},s),i.addEventListener("compositionend",()=>{O=!1,m({query:i.value})},s),i.addEventListener("input",u=>{!O&&!u.isComposing&&m({query:i.value})},s),o.addEventListener("submit",u=>{u.preventDefault(),m({query:i.value}),i.value=h.query,U(z)},s),c.addEventListener("change",()=>m({stage:c.value}),s),l.addEventListener("change",()=>m({progress:l.value}),s),e.addEventListener("click",u=>{let _=u.target.closest("[data-codecat-topic]");_&&m({topic:_.dataset.codecatTopic});let w=u.target.closest("[data-codecat-language]");w&&m({language:w.dataset.codecatLanguage});let k=u.target.closest("[data-codecat-jump]");k?.dataset.codecatJump==="path"&&U(a("#codecat-path-title")),k?.dataset.codecatJump==="results"&&($(),i.scrollIntoView({block:"start",behavior:"instant"}),i.focus({preventScroll:!0})),u.target.closest("[data-codecat-reset]")&&($(),i.focus())},s),()=>r.abort()}function xe(e,t){if(!e||!q.has(t))return;let n=e.querySelector('[data-codecat-card="'+t+'"]');n&&(n.scrollIntoView({block:"center",behavior:"instant"}),n.querySelector("[data-codecat-start]").focus({preventScroll:!0}))}var L;function Gt(e){let t=location.hash,n=C(e.slice(2)),r=G(t)?.hash;L?.remember(),L=void 0;let s=ee(t,I),a;return{section:"practice",html:ke(n,{practiceSource:r}),afterNavigation(){X(s),n.from&&xe(a,n.from)},mount(o,{onHashReplace:i}){a=o.querySelector("[data-coding-catalogue]");let c=t,l={remember:()=>Y(c,I)};L=l;let g=Se(a,n,z=>{if(location.hash!==c)return;let v=J(z);c!==v&&(history.replaceState(history.state,"",v),c=v,i(v))});return()=>{l===L&&(l.remember(),L=void 0),g()}}}}export{Gt as prepareCodingCatalogueEntry};
export const styleSources = {"styles/coding-catalogue.css":"#main:has(>.codecat-page){width:100%;max-width:none;padding:20px 0 0}.page.codecat-page{--codecat-ink: #0c2440;--codecat-paper: #fffaf0;--codecat-line: #dac6a8;--codecat-gold: #9b641c;width:min(1540px,calc(100% - 36px));max-width:none;margin-inline:auto;padding:0 0 32px;display:grid;grid-template-columns:clamp(172px,14vw,215px) minmax(0,1fr);gap:18px;color:var(--codecat-ink)}.codecat-page *,.codecat-page *:before{box-sizing:border-box}.codecat-page [hidden]{display:none!important}.codecat-page :is(button,a,input,select,summary):focus-visible{outline:3px solid #825318;outline-offset:3px}.codecat-page :is(button,input,select){font:inherit}.codecat-main{min-width:0}.codecat-page .icon{flex:none;width:1.25em;height:1.25em}#codecat-path-title,.codecat-search input{scroll-margin-top:6rem}.codecat-directions{align-self:stretch;background:#fff9eee0;border:1px solid #e1d5c0;border-radius:18px;padding:18px 7px;box-shadow:0 2px 8px #6c462810}.codecat-directions :is(.codecat-side-title,a,button,summary){display:flex;width:100%;align-items:center;gap:11px;min-height:50px;padding:8px 11px;border:0;border-radius:11px;background:transparent;color:var(--codecat-ink);font-weight:760;text-align:left;text-decoration:none}.codecat-directions>:is(a,button){margin-block:6px}.codecat-directions :is(a,button,summary):hover{background:#ffeac9;color:var(--codecat-ink)}.codecat-directions .codecat-side-title{background:#ffdfae;border-inline-start:4px solid #d79731;border-radius:0 11px 11px 0}.codecat-directions .illustrated-icon{width:25px;height:25px}.codecat-topics{margin:8px 0 0;border-top:1px solid var(--codecat-line)}.codecat-topics summary{cursor:pointer}.codecat-topics summary:after{content:\"＋\";margin-inline-start:auto;font-weight:650}.codecat-topics[open] summary:after{content:\"−\"}.codecat-directions [aria-pressed=true]{background:#ffebc8}.codecat-hero{position:relative;isolation:isolate;display:flex;align-items:center;min-height:clamp(190px,16vw,260px);overflow:hidden;border-radius:21px;color:#fff6e6;background:radial-gradient(ellipse at 53% 115%,#1b5178,transparent 70%),#062345}.codecat-hero-copy{position:relative;z-index:1;padding:16px clamp(22px,3.6vw,58px)}#main .codecat-hero h1{color:inherit;margin:0;font:850 clamp(2.6rem,4.8vw,4.65rem)/1.1 NotoSC,system-ui,sans-serif;letter-spacing:.035em}.codecat-hero h1:after{content:\"\";display:block;width:42%;height:6px;border-radius:50%;background:#ffd05c;margin:5px 1px 8px auto;transform:rotate(-3deg)}#main .codecat-hero p{color:inherit;font-size:clamp(1rem,2vw,1.85rem);font-weight:720;margin:2px 0}.codecat-hero a{display:inline-flex;align-items:center;min-height:38px;gap:5px;color:#ffdb8f;font-size:1rem;font-weight:700;text-underline-offset:4px}.codecat-hero a:hover{text-decoration:underline}.codecat-hero a:focus-visible{outline-color:#ffd06e}.codecat-hero-art{position:absolute;z-index:-1;inset:0 0 0 auto;width:70%;height:100%;object-fit:cover;object-position:center 48%;mask-image:linear-gradient(90deg,transparent,#000 15%)}.codecat-path{margin-block:16px 24px}.codecat-path header{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 11px}#main .codecat-path h2{margin:0;color:var(--codecat-ink);font-size:clamp(1.5rem,2.55vw,2.5rem);font-weight:840}#main .codecat-path header p{margin:0;color:#493719;font-weight:700;white-space:nowrap}.codecat-path ol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;list-style:none;margin:0;padding:0}.codecat-path li{min-width:0}.codecat-step{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:\"number title progress\" \"symbol skill skill\" \"symbol level arrow\";gap:5px 10px;align-items:center;min-height:134px;padding:12px clamp(9px,1.15vw,18px);border:1px solid #d9b680;border-radius:16px;background:#fffaf0ed;box-shadow:0 3px 4px #57371316;color:var(--codecat-ink);text-decoration:none;transition:box-shadow .16s ease,border-color .16s ease}.codecat-step:hover{border-color:#af742a;box-shadow:0 4px 14px #7e511c35;color:var(--codecat-ink)}.codecat-step-number{grid-area:number;align-self:center;padding-inline-end:8px;border-inline-end:1px solid var(--codecat-gold);color:var(--codecat-gold);font:italic 790 clamp(1.55rem,2.8vw,2.75rem)/1 Georgia,serif}.codecat-step strong{grid-area:title;font-size:clamp(1.06rem,1.75vw,1.62rem);line-height:1.24;overflow-wrap:anywhere}.codecat-step .codecat-status{grid-area:progress;justify-self:end}.codecat-step-skill{grid-area:skill}.codecat-step-level{grid-area:level;justify-self:start;background:#fce3ad;color:#382911;border-radius:12px;padding:3px 8px;font-weight:690}.codecat-step-arrow{grid-area:arrow;justify-self:end}.codecat-step-icon,.codecat-row-art{display:grid;place-items:center;width:52px;height:52px;border:1px solid #efdcb8;border-radius:12px;background:#fcf0d9}.codecat-step-icon{grid-area:symbol}.codecat-step-icon .icon{width:30px;height:30px}.codecat-status{display:inline-flex;align-items:center;gap:4px;min-height:24px;font-size:.88rem;font-weight:760;white-space:nowrap}.codecat-status .icon{width:1em;height:1em}.codecat-status[data-progress=passed]{color:#155d34}.codecat-status[data-progress=draft]{color:#86520d}.codecat-status[data-progress=new]{color:#4f473b}.codecat-step .codecat-status{border-radius:999px;padding:3px 7px;background:#f0e7d8}.codecat-step .codecat-status[data-progress=passed]{background:#dcefdc}.codecat-step .codecat-status[data-progress=draft]{background:#fce7b9}.codecat-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 12px}.codecat-toolbar .sr-only{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}.codecat-search{flex:1 1 218px;min-width:0}.codecat-search label{display:flex;align-items:center;gap:7px;width:100%;min-height:40px;padding:0 14px;border:1px solid #a49a8c;border-radius:999px;background:#fffaf2}.codecat-search input{width:100%;min-height:38px;min-width:0;padding:0;border:0;background:none;color:var(--codecat-ink)}.codecat-language-filters,.codecat-selects{display:flex;flex-wrap:wrap;gap:7px}.codecat-toolbar :is(button,select),.codecat-empty button{min-height:40px;padding:2px 12px;border:1px solid #c7bca9;border-radius:999px;color:var(--codecat-ink);background:var(--codecat-paper)}.codecat-language-filters [aria-pressed=true],.codecat-toolbar button:hover,.codecat-empty button:hover{border-color:#102a47;color:#fff9e9;background:#102a47}#main .codecat-toolbar [data-codecat-count]{margin:0 0 0 auto;color:var(--codecat-ink);font-weight:660;white-space:nowrap}.codecat-cards{display:grid;gap:11px}.codecat-card{display:grid;grid-template-columns:auto minmax(180px,1fr) minmax(220px,.42fr) minmax(105px,.3fr) auto;align-items:center;gap:12px 15px;min-width:0;padding:12px 15px;border:1px solid var(--codecat-line);border-radius:15px;background:#fffaf2e8;box-shadow:0 2px 5px #64452a15}.codecat-card:hover{border-color:#b38852}.codecat-origin{outline:2px solid #996529;outline-offset:1px}.codecat-row-art .illustrated-icon{width:35px;height:35px}#main .codecat-card h3{margin:0;color:var(--codecat-ink);line-height:1.26;font-size:clamp(1.13rem,1.65vw,1.5rem);font-weight:830}#main .codecat-description{margin:4px 0 0;color:#203246;line-height:1.5}.codecat-links{display:flex;gap:2px 12px;flex-wrap:wrap;margin-top:2px}.codecat-links a{display:inline-flex;align-items:center;min-height:28px;color:#5d421f;text-decoration:underline;text-underline-offset:3px}.codecat-card-languages{display:flex;align-items:center;flex-wrap:wrap;gap:5px}.codecat-card-languages span{padding:3px 7px;border-radius:7px;background:#d9e9ff;color:#142c48;font-weight:730}.codecat-card-languages [data-language=javascript]{background:#ffe4a4}.codecat-card-languages [data-language=java]{background:#ebdff5}.codecat-card-progress{display:grid;justify-items:start;gap:4px;padding-inline-start:13px;border-inline-start:1px solid #bf9b6c}.codecat-stage-label{font-size:.9rem;color:#573919;font-weight:680}.codecat-start{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:4px 14px;border-radius:11px;background:#0b2747;color:#fff8ef;font-weight:800;text-decoration:none}.codecat-start:hover{background:#204c72;color:#fff8ef}.codecat-empty{border:1px solid var(--codecat-line);border-radius:13px;padding:15px 20px;background:var(--codecat-paper)}#main .codecat-empty p{margin:0 0 .55rem}@media(max-width:1150px){.codecat-step{grid-template-areas:\"number title title\" \"symbol skill skill\" \"progress level arrow\";grid-template-columns:auto minmax(0,1fr) auto}.codecat-step .codecat-status{justify-self:start}}@media(max-width:920px){.page.codecat-page{grid-template-columns:minmax(0,1fr)}.codecat-directions{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:5px;align-self:start}.codecat-directions :is(.codecat-side-title,a,button,summary){width:auto;min-height:42px;margin:0;gap:5px}.codecat-directions .codecat-side-title{border:0;border-radius:9px}.codecat-topics{margin:0;border:0}.codecat-direction-list{display:flex;flex-wrap:wrap;gap:3px}.codecat-card{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:\"image copy start\" \". languages progress\"}.codecat-row-art{grid-area:image}.codecat-card-copy{grid-area:copy}.codecat-card-languages{grid-area:languages}.codecat-card-progress{grid-area:progress;padding-inline-start:0;border:0}.codecat-start{grid-area:start}}@media(max-width:640px){#main:has(>.codecat-page){padding-top:8px}.page.codecat-page{width:calc(100% - 20px);gap:9px}.codecat-directions :is(.codecat-side-title,a,button,summary){font-size:.92rem;padding:5px 7px;min-height:38px}.codecat-hero{min-height:clamp(148px,40vw,178px);border-radius:15px}.codecat-hero-copy{padding:10px 13px;max-width:61%}#main .codecat-hero h1{font-size:clamp(1.86rem,8.8vw,3.4rem)}#main .codecat-hero p{font-size:1rem;text-wrap:balance}.codecat-hero-art{width:67%;object-position:20% center;mask-image:linear-gradient(90deg,transparent 1%,#000 43%)}.codecat-path{margin-block:14px 18px}.codecat-path header{flex-wrap:wrap;gap:2px}.codecat-path ol{grid-template-columns:1fr;gap:7px}.codecat-step{grid-template-areas:\"number title progress\" \"symbol skill skill\" \"symbol level arrow\";min-height:100px;padding:8px 10px}.codecat-step-icon{width:43px;height:43px}.codecat-toolbar{gap:7px}.codecat-search{flex-basis:100%}.codecat-toolbar :is(button,select){min-height:38px;padding-inline:9px}.codecat-card{grid-template-areas:\"image copy copy\" \"languages languages start\" \"progress progress start\";grid-template-columns:auto minmax(0,1fr) auto;gap:5px 8px;padding:9px}.codecat-card-progress{display:flex;flex-wrap:wrap;gap:0 8px;align-items:baseline}.codecat-stage-label{font-size:.85rem}}@media(prefers-reduced-motion:reduce){.codecat-step{transition:none}}\n"};
