import test from 'node:test';
import assert from 'node:assert/strict';
import { units } from '../src/content/core-gap-cs.js';
import { courses, questions, knowledge } from '../src/content/index.js';

const firstUnit=id=>units.find(unit=>unit.chapterId===id);
const selected=(id,index)=>{const question=firstUnit(id).questions[index];return question.choices[question.answer];};

test('二十三个补充单元关联计算机章节，具有正文、推演、反例和 69 道原创完整题目',()=>{
  const valid=new Set(courses.filter(course=>course.subject==='cs').flatMap(course=>course.chapters.map(ch=>ch.id)));
  assert.equal(units.length,23);assert.equal(new Set(units.map(unit=>unit.chapterId)).size,19);
  const prompts=new Set();
  for(const unit of units){
    assert(valid.has(unit.chapterId),unit.chapterId);
    assert(unit.title&&unit.formula&&unit.counterexample);
    assert(unit.body.length>=4&&unit.body.every(text=>typeof text==='string'&&text.trim()));
    assert(unit.steps.length>=5&&unit.steps.every(text=>typeof text==='string'&&text.trim()));
    assert.equal(unit.questions.length,3);
    for(const q of unit.questions){
      assert(!prompts.has(q.prompt));prompts.add(q.prompt);
      assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
      assert(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length);
      assert(q.explanation.length>=30);
    }
  }
  assert.equal(prompts.size,69);
});

function mergeSortTrace(records,takeLeftOnEqual=true){
  let comparisons=0;const merges=[];
  function sort(values){
    if(values.length<2)return values.slice();
    const middle=Math.floor(values.length/2),left=sort(values.slice(0,middle)),right=sort(values.slice(middle));
    let i=0,j=0;const out=[];
    while(i<left.length&&j<right.length){
      comparisons++;
      if(left[i].size<right[j].size||(takeLeftOnEqual&&left[i].size===right[j].size))out.push(left[i++]);
      else out.push(right[j++]);
    }
    out.push(...left.slice(i),...right.slice(j));merges.push(out.map(v=>v.id));return out;
  }
  const result=sort(records);return {result,comparisons,merges};
}
function* permutations(values){
  if(!values.length){yield [];return;}
  for(let i=0;i<values.length;i++)for(const rest of permutations(values.filter((_,j)=>j!==i)))yield [values[i],...rest];
}

test('独立归并推演核对每层、5次比较及同键记录稳定性',()=>{
  const records=[{size:7,id:'A'},{size:2,id:'B'},{size:5,id:'C'},{size:2,id:'D'}];
  const trace=mergeSortTrace(records);
  assert.deepEqual(trace.merges,[['B','A'],['D','C'],['B','D','C','A']]);
  assert.equal(trace.comparisons,5);
  assert.deepEqual(trace.result.map(v=>v.size),[2,2,5,7]);
  assert.equal(selected('algorithms-sort',0),'[2B,2D,5C,7A]');
  assert.equal(selected('algorithms-sort',1),trace.comparisons+'次');
  const unstable=mergeSortTrace(records,false);
  assert.deepEqual(unstable.result.map(v=>v.size),[2,2,5,7]);
  assert.deepEqual(unstable.result.filter(v=>v.size===2).map(v=>v.id),['D','B']);
});

test('穷举4项输入验证比较上界，递推独立检查8项最坏17次',()=>{
  const counts=[...permutations([1,2,3,4])].map(values=>mergeSortTrace(values.map(size=>({size,id:size}))).comparisons);
  assert.equal(counts.length,24);assert.equal(Math.max(...counts),5);assert(Math.min(...counts)<5);
  const worst=n=>n<2?0:worst(n/2)*2+n-1;
  for(const n of [1,2,4,8,16])assert.equal(worst(n),n*Math.log2(n)-n+1);
  assert.equal(worst(8),17);
});

function quickSortTrace(values){
  const array=values.slice(),partitions=[];let comparisons=0;
  function sort(low,high){
    if(low>=high)return;
    const pivot=array[high];let i=low;const scans=[];
    for(let j=low;j<high;j++){
      comparisons++;
      if(array[j]<=pivot){[array[i],array[j]]=[array[j],array[i]];i++;}
      scans.push(array.slice(low,high+1));
    }
    [array[i],array[high]]=[array[high],array[i]];
    partitions.push({low,high,pivot,index:i,array:array.slice(),scans});
    sort(low,i-1);sort(i+1,high);
  }
  sort(0,array.length-1);return {array,comparisons,partitions};
}

test('独立快速排序演算核对第一次划分仍有逆序与最终4次比较',()=>{
  const trace=quickSortTrace([4,3,1,2]);
  assert.deepEqual(trace.partitions[0].scans,[[4,3,1,2],[4,3,1,2],[1,3,4,2]]);
  assert.deepEqual(trace.partitions[0].array,[1,2,4,3]);assert.equal(trace.partitions[0].index,1);
  assert.deepEqual(trace.array,[1,2,3,4]);assert.equal(trace.comparisons,4);
  assert.equal(selected('algorithms-cost',0),'得到[1,2,4,3]，基准在下标1，右侧还需排序');
});

test('排序/全相等两类最坏输入均为15次，随机换同值基准不改变计数',()=>{
  for(const values of [[1,2,3,4,5,6],Array(6).fill(8)]){
    const trace=quickSortTrace(values);assert.equal(trace.comparisons,15);
    assert.deepEqual(trace.partitions.map(item=>item.high-item.low),[5,4,3,2,1]);
  }
  for(let n=2;n<=12;n++)assert.equal(quickSortTrace(Array(n).fill(8)).comparisons,n*(n-1)/2);
  for(const values of permutations([1,2,3,4]))assert.deepEqual(quickSortTrace(values).array,[1,2,3,4]);
  assert.equal(selected('algorithms-cost',1),'15次');
  assert.equal(selected('algorithms-cost',2),'每轮仍把其余值归到同一侧，比较仍为15次');
});

function closure(attributes,dependencies){
  const result=new Set(attributes);let changed=true;
  while(changed){changed=false;for(const [left,right]of dependencies)if([...left].every(a=>result.has(a)))for(const a of right)if(!result.has(a)){result.add(a);changed=true;}}
  return [...result].sort().join('');
}
function subsets(attributes){return Array.from({length:2**attributes.length},(_,mask)=>[...attributes].filter((_,i)=>mask&(1<<i)).join(''));}
function keys(attributes,dependencies){
  return subsets(attributes).filter(set=>closure(set,dependencies)===attributes.split('').sort().join('')&&!subsets(set).some(smaller=>smaller!==set&&closure(smaller,dependencies)===attributes.split('').sort().join('')));
}
function project(rows,attributes){
  return [...new Map(rows.map(row=>{const projected=Object.fromEntries([...attributes].map(a=>[a,row[a]]));return [JSON.stringify(projected),projected];})).values()];
}
function join(left,right){
  const out=[];for(const a of left)for(const b of right)if(Object.keys(a).filter(key=>key in b).every(key=>a[key]===b[key]))out.push({...a,...b});return out;
}
function satisfies(rows,[left,right]){return rows.every(a=>rows.every(b=>![...left].every(key=>a[key]===b[key])||[...right].every(key=>a[key]===b[key])));}

test('闭包与候选键独立求解：SC唯一，第二模式AB/AC且C不是超键',()=>{
  const first=[['SC','I'],['I','O']],second=[['AB','C'],['C','B']];
  assert.deepEqual(keys('SCIO',first),['SC']);assert.equal(closure('I',first),'IO');
  assert.equal(closure('S',first),'S');assert.equal(closure('C',first),'C');
  assert.deepEqual(keys('ABC',second),['AB','AC']);assert.equal(closure('C',second),'BC');
  // For 3NF, every RHS attribute in the second schema is prime; C still fails BCNF.
  assert.equal([...new Set(keys('ABC',second).join(''))].sort().join(''),'ABC');
  assert.equal(selected('database-keys',0),'SC是候选键；满足2NF但不满足3NF');
});

test('实际投影/自然连接验证两条原记录无损，错误分解产生两条伪记录',()=>{
  const original=[{S:'s1',C:'c1',I:'i1',O:'o1'},{S:'s2',C:'c2',I:'i1',O:'o1'}];
  const dependencies=[['SC','I'],['I','O']];assert(dependencies.every(fd=>satisfies(original,fd)));
  const correct=join(project(original,'SCI'),project(original,'IO'));assert.deepEqual(correct,original);
  const lossy=join(project(original,'SI'),project(original,'CIO'));assert.equal(lossy.length,4);
  const extra=lossy.filter(row=>!original.some(prior=>Object.keys(prior).every(key=>prior[key]===row[key])));
  assert.equal(extra.length,2);assert.deepEqual(extra.map(row=>row.S+row.C),['s1c2','s2c1']);
  assert.equal(closure('I',dependencies),'IO');
});

test('第二分解可无损但不依赖保持：局部闭包与反例连接分别验算',()=>{
  const originalFDs=[['AB','C'],['C','B']],localFDs=[['C','B']];
  assert.equal(closure('C',originalFDs),'BC');assert.equal(closure('AB',originalFDs),'ABC');assert.equal(closure('AB',localFDs),'AB');
  const cb=[{C:'c1',B:'b1'},{C:'c2',B:'b1'}],ac=[{A:'a1',C:'c1'},{A:'a1',C:'c2'}];
  assert(satisfies(cb,['C','B']));
  const joined=join(cb,ac);assert.equal(joined.length,2);assert(!satisfies(joined,['AB','C']));
  const legal=[{A:'a1',B:'b1',C:'c1'},{A:'a2',B:'b1',C:'c2'}];
  assert(originalFDs.every(fd=>satisfies(legal,fd)));
  assert.deepEqual(join(project(legal,'AC'),project(legal,'CB')).map(r=>[r.A,r.B,r.C]),legal.map(r=>[r.A,r.B,r.C]));
});

test('职业责任例题独立复算完整均值/中位数/异常排除后的不同样本',()=>{
  const timings=[10,11,10,12,11,10,12,11,10,103],sorted=timings.toSorted((a,b)=>a-b);
  const total=timings.reduce((sum,value)=>sum+value,0),mean=total/timings.length,median=(sorted[4]+sorted[5])/2;
  assert.equal(total,200);assert.equal(mean,20);assert.equal(median,11);assert.equal(Math.max(...timings),103);
  assert.equal(timings.filter(value=>value!==103).length,9);assert(Math.abs((total-103)/9-10.777777777777779)<1e-12);
  assert.equal(selected('testing-version',0),'均值20 ms、中位数11 ms，并说明103 ms这一记录及调查情况');
});

test('许可题限定到给定材料与原文，正文说明工程判断边界及出处',()=>{
  const unit=firstUnit('testing-version');
  assert(unit.body.some(p=>p.includes('特定法域')&&p.includes('法律结论')));
  assert(unit.body.some(p=>p.includes('ACM')&&p.includes('SPDX')&&p.includes('第4条')));
  assert.equal(selected('testing-version',1),'附许可副本，标明文件修改，保留相关通知及适用的NOTICE信息');
  assert.equal(selected('testing-version',2),'保留A所需通知；将C列为待确认，补证或换成许可明确的素材');
  // These checks validate question scope; they deliberately do not automate a legal verdict.
});

const treeUnits=units.slice(4);
const treeAnswer=(unit,index)=>{const q=treeUnits[unit].questions[index];return q.choices[q.answer];};

test('追加树单元保留已发布题号，并从课程、图谱和公共题库形成真实深链',()=>{
  const original=['algorithms-sort','algorithms-cost','database-keys','testing-version'];
  assert.deepEqual(units.slice(0,4).map(unit=>unit.chapterId),original);
  for(const chapterId of original)for(let i=1;i<=3;i++){
    const q=questions.find(question=>question.id==='q-topic-'+chapterId+'-1-'+i);
    assert(q);assert.equal(q.prompt,units.find(unit=>unit.chapterId===chapterId).questions[i-1].prompt);
  }
  const treeCourse=courses.find(course=>course.id==='cs-trees');
  const expected=['topic-cs-trees-2-1','topic-cs-trees-2-2','topic-cs-trees-6-1'];
  const topics=treeCourse.chapters.flatMap(ch=>ch.topics||[]);
  assert.deepEqual(topics.map(topic=>topic.id),expected);
  for(const [i,id] of expected.entries()){
    const unit=treeUnits[i],topic=topics.find(item=>item.id===id);
    assert.equal(topic.title,unit.title);
    assert(knowledge.some(node=>node.chapterId===unit.chapterId&&node.topics?.some(item=>item.id===id)));
    for(let j=1;j<=3;j++){
      const q=questions.find(question=>question.id==='q-'+id+'-'+j);
      assert(q);assert.equal(q.subject,'cs');assert.equal(q.courseId,'cs-trees');
      assert.equal(q.chapterId,unit.chapterId);assert.equal(q.prompt,unit.questions[j-1].prompt);
      assert.equal(q.answer,unit.questions[j-1].answer);assert.equal(q.explanation,unit.questions[j-1].explanation);
    }
  }
});

// Independent executable models validate the lesson, not the production renderer.
const avlHeight=node=>node?.height??-1;
const avlUpdate=node=>{node.height=1+Math.max(avlHeight(node.left),avlHeight(node.right));return node;};
const avlBalance=node=>avlHeight(node.left)-avlHeight(node.right);
function avlRotate(node,direction,log=[]){
  const left=direction==='left',promoted=left?node.right:node.left;
  const middle=left?promoted.left:promoted.right;
  if(left){node.right=middle;promoted.left=node;}else{node.left=middle;promoted.right=node;}
  avlUpdate(node);avlUpdate(promoted);log.push(direction+':'+node.key);return promoted;
}
function avlInsert(root,key,log=[],balance=true){
  if(!root)return {key,left:null,right:null,height:0};
  if(key===root.key)return root;
  if(key<root.key)root.left=avlInsert(root.left,key,log,balance);
  else root.right=avlInsert(root.right,key,log,balance);
  avlUpdate(root);if(!balance)return root;
  if(avlBalance(root)>1){
    if(avlBalance(root.left)<0)root.left=avlRotate(root.left,'left',log);
    return avlRotate(root,'right',log);
  }
  if(avlBalance(root)<-1){
    if(avlBalance(root.right)>0)root.right=avlRotate(root.right,'right',log);
    return avlRotate(root,'left',log);
  }
  return root;
}
function avlBuild(keys,balance=true){
  let root=null;const log=[],roots=[];
  for(const key of keys){root=avlInsert(root,key,log,balance);roots.push(root.key);}
  return {root,log,roots};
}
function avlInorder(root){return root?[...avlInorder(root.left),root.key,...avlInorder(root.right)]:[];}
function inspectAvl(root,expected){
  const seen=new Set();
  function visit(node,low=-Infinity,high=Infinity){
    if(!node)return -1;
    assert(!seen.has(node),'cycle or shared child');seen.add(node);
    assert(node.key>low&&node.key<high,'global BST ordering');
    const left=visit(node.left,low,node.key),right=visit(node.right,node.key,high);
    const trueHeight=1+Math.max(left,right);
    assert.equal(node.height,trueHeight,'cached height for '+node.key);
    assert(Math.abs(left-right)<=1,'balance for '+node.key);return trueHeight;
  }
  const height=visit(root);
  assert.deepEqual(avlInorder(root),[...new Set(expected)].sort((a,b)=>a-b),'key set');return height;
}
function avlSearch(root,key){
  const path=[];while(root){path.push(root.key);if(root.key===key)return {found:true,path};root=key<root.key?root.left:root.right;}
  return {found:false,path};
}

test('普通BST退化与AVL逐次根、四种旋转方向均由实际插入独立复算',()=>{
  const keys=[1,2,3,4,5,6,7],ordinary=avlBuild(keys,false),balanced=avlBuild(keys);
  assert.equal(ordinary.root.height,6);assert.equal(avlSearch(ordinary.root,7).path.length,7);
  assert.deepEqual(balanced.roots,[1,1,2,2,2,4,4]);assert.equal(inspectAvl(balanced.root,keys),2);
  assert.deepEqual(avlSearch(balanced.root,7).path,[4,6,7]);
  const cases=[[[30,20,10],['right:30']],[[10,20,30],['left:10']],[[30,10,20],['left:10','right:30']],[[10,30,20],['right:30','left:10']]];
  for(const [input,expectedLog] of cases){
    const tree=avlBuild(input);assert.deepEqual(tree.log,expectedLog);
    assert.equal(tree.root.key,20);assert.equal(inspectAvl(tree.root,input),1);
    assert.equal(tree.root.left.key,10);assert.equal(tree.root.right.key,30);
  }
  assert.equal(treeAnswer(0,0),'高度6，比较7次');assert.equal(treeAnswer(0,1),'对30右旋，新根20高度1');
  assert.equal(treeAnswer(1,0),'先对10左旋，再对30右旋');
});

test('最少节点递推与同为7节点但高度2或3的实例共同检查复杂度边界',()=>{
  const minimum=h=>h<0?0:h===0?1:1+minimum(h-1)+minimum(h-2);
  assert.deepEqual([-1,0,1,2,3,4].map(minimum),[0,1,2,4,7,12]);
  const tall=avlBuild([5,3,7,2,4,6,1]);assert.equal(inspectAvl(tall.root,[1,2,3,4,5,6,7]),3);
  assert.equal(inspectAvl(avlBuild([4,2,6,1,3,5,7]).root,[1,2,3,4,5,6,7]),2);
  assert.equal(treeAnswer(0,2),'高度3至少需7节点；7节点AVL树可能高2或高3');
});

test('非空中间子树正确迁移，错误高度更新与单旋修LR确实被独立检查器拒绝',()=>{
  const keys=[40,20,50,10,30,5],tree=avlBuild(keys);
  assert.deepEqual(tree.log,['right:40']);assert.equal(tree.root.key,20);
  assert.equal(tree.root.right.key,40);assert.equal(tree.root.right.left.key,30);
  assert.equal(tree.root.left.height,1);assert.equal(tree.root.right.height,1);
  assert.equal(inspectAvl(tree.root,keys),2);assert.deepEqual(avlInorder(tree.root),[5,10,20,30,40,50]);
  assert.equal(treeAnswer(1,1),'成为40的左子树');assert.equal(treeAnswer(1,2),'先把40更新为1，再把20更新为2');
  const wrong=avlBuild(keys,false).root,promoted=wrong.left,middle=promoted.right;
  wrong.left=middle;promoted.right=wrong;
  avlUpdate(promoted);assert.equal(promoted.height,4);avlUpdate(wrong);assert.equal(wrong.height,1);
  assert.throws(()=>inspectAvl(promoted,keys),/cached height/);
  avlUpdate(promoted);assert.equal(inspectAvl(promoted,keys),2);
  const missing=avlBuild(keys).root;missing.right.left=null;avlUpdate(missing.right);avlUpdate(missing);
  assert.throws(()=>inspectAvl(missing,keys),/key set/);
  const wrongLR=avlRotate(avlBuild([30,10,20],false).root,'right');
  assert.throws(()=>inspectAvl(wrongLR,[30,10,20]),/balance/);
});

test('AVL穷举六键720种插入顺序，每一步独立验证全局顺序、高度和平衡；重复键不增节点',()=>{
  let count=0;
  for(const input of permutations([1,2,3,4,5,6])){
    let root=null;const inserted=[];
    for(const key of input){root=avlInsert(root,key);inserted.push(key);inspectAvl(root,inserted);}
    root=avlInsert(root,4);inspectAvl(root,input);assert.equal(avlInorder(root).length,6);count++;
  }
  assert.equal(count,720);
});

const bplusLeaf=keys=>({leaf:true,keys,children:[],next:null});
function bplusChild(node,key,equalLeft=false){
  const index=node.keys.findIndex(separator=>equalLeft?separator>=key:separator>key);
  return index<0?node.keys.length:index;
}
function bplusInsert(root,key,events=[]){
  function insert(page){
    if(page.leaf){
      if(page.keys.includes(key))return null;
      const position=page.keys.findIndex(value=>value>key);
      page.keys.splice(position<0?page.keys.length:position,0,key);
      if(page.keys.length<=3)return null;
      const right=bplusLeaf(page.keys.splice(2));right.next=page.next;page.next=right;
      const separator=right.keys[0];events.push({kind:'leaf',separator,left:page.keys.slice(),right:right.keys.slice()});
      return {separator,right};
    }
    const index=bplusChild(page,key),split=insert(page.children[index]);
    if(!split)return null;
    page.keys.splice(index,0,split.separator);page.children.splice(index+1,0,split.right);
    if(page.keys.length<=3)return null;
    const separator=page.keys[2],right={leaf:false,keys:page.keys.slice(3),children:page.children.slice(3),next:null};
    page.keys=page.keys.slice(0,2);page.children=page.children.slice(0,3);
    events.push({kind:'inner',separator,left:page.keys.slice(),right:right.keys.slice()});return {separator,right};
  }
  if(!root)root=bplusLeaf([]);
  const split=insert(root);
  return split?{leaf:false,keys:[split.separator],children:[root,split.right],next:null}:root;
}
function bplusBuild(keys){let root=null;const events=[];for(const key of keys)root=bplusInsert(root,key,events);return {root,events};}
function bplusFind(root,key,equalLeft=false){
  let page=root;const path=[];
  while(page){path.push(page);if(page.leaf)return {found:page.keys.includes(key),page,path};page=page.children[bplusChild(page,key,equalLeft)];}
  return {found:false,page:null,path};
}
function bplusRange(root,low,high){
  if(low>high)return {keys:[],leaves:[],pages:[]};
  const start=bplusFind(root,low),leaves=[],keys=[],pages=start.path.slice(0,-1);
  let page=start.page;
  while(page){
    leaves.push(page);pages.push(page);
    for(const key of page.keys){if(key>high)return {keys,leaves,pages};if(key>=low)keys.push(key);}
    page=page.next;
  }
  return {keys,leaves,pages};
}
function inspectBplus(root,expected){
  const leaves=[],depths=new Set(),seen=new Set();
  function visit(page,depth=0){
    assert(!seen.has(page),'page cycle');seen.add(page);
    assert(page.keys.length<=3,'capacity');
    for(let i=1;i<page.keys.length;i++)assert(page.keys[i-1]<page.keys[i],'page sorted');
    if(page.leaf){
      assert.equal(page.children.length,0);if(page!==root)assert(page.keys.length>=2,'leaf occupancy');
      leaves.push(page);depths.add(depth);return {low:page.keys[0],high:page.keys.at(-1)};
    }
    assert(page.keys.length>=1,'internal occupancy');assert.equal(page.children.length,page.keys.length+1);
    const children=page.children.map(child=>visit(child,depth+1));
    for(let i=0;i<page.keys.length;i++){
      assert.equal(page.keys[i],children[i+1].low,'separator is right minimum');
      assert(children[i].high<page.keys[i],'subtree separation');
    }
    return {low:children[0].low,high:children.at(-1).high};
  }
  visit(root);assert.equal(depths.size,1,'same leaf depth');
  for(let i=0;i<leaves.length;i++)assert.equal(leaves[i].next,leaves[i+1]||null,'leaf chain');
  assert.deepEqual(leaves.flatMap(page=>page.keys),[...new Set(expected)].sort((a,b)=>a-b),'record key set');
  return {leaves,depth:[...depths][0]};
}

test('B+树独立插入复算每次叶分裂、内部提升及容量、叶深与记录保留',()=>{
  const keys=Array.from({length:10},(_,i)=>i+1),tree=bplusBuild(keys);
  assert.deepEqual(tree.events,[
    {kind:'leaf',separator:3,left:[1,2],right:[3,4]},
    {kind:'leaf',separator:5,left:[3,4],right:[5,6]},
    {kind:'leaf',separator:7,left:[5,6],right:[7,8]},
    {kind:'leaf',separator:9,left:[7,8],right:[9,10]},
    {kind:'inner',separator:7,left:[3,5],right:[9]},
  ]);
  assert.deepEqual(tree.root.keys,[7]);assert.deepEqual(tree.root.children.map(page=>page.keys),[[3,5],[9]]);
  const checked=inspectBplus(tree.root,keys);assert.equal(checked.depth,2);
  assert.deepEqual(checked.leaves.map(page=>page.keys),[[1,2],[3,4],[5,6],[7,8],[9,10]]);
  assert.equal(treeAnswer(2,0),'根用3作分隔键，右叶[3,4]仍保留键3及记录引用');
  assert.equal(treeAnswer(2,1),'根[7]，左[3,5]，右[9]');
});

test('B+树相等向右及范围边界由实际搜索验证，范围输出六项、四叶页、六不同页',()=>{
  const tree=bplusBuild(Array.from({length:10},(_,i)=>i+1)).root;
  for(let key=1;key<=10;key++)assert(bplusFind(tree,key).found);
  assert(!bplusFind(tree,0).found);assert(!bplusFind(tree,11).found);
  assert.deepEqual(bplusFind(tree,7).path.map(page=>page.keys),[[7],[9],[7,8]]);
  const range=bplusRange(tree,4,9);assert.deepEqual(range.keys,[4,5,6,7,8,9]);
  assert.equal(range.leaves.length,4);assert.equal(new Set(range.pages).size,6);
  assert(!range.pages.includes(tree.children[1]));
  assert.equal(treeAnswer(2,2),'输出[4,5,6,7,8,9]，扫描4片叶');
  assert(!bplusFind(tree,7,true).found);
  assert.deepEqual(bplusFind(tree,7,true).path.at(-1).keys,[5,6]);
  const lost=bplusBuild([1,2,3,4]).root;lost.children[1].keys.shift();
  assert(!bplusFind(lost,3).found);assert.throws(()=>inspectBplus(lost,[1,2,3,4]),/occupancy|separator|record key set/);
});

test('B+树插入顺序、重复键及多层分裂回归：720种排列和三种40键序列保持叶链',()=>{
  let count=0;
  const check=input=>{
    let root=null;const inserted=[];
    for(const key of input){root=bplusInsert(root,key);inserted.push(key);inspectBplus(root,inserted);}
    root=bplusInsert(root,input[0]);inspectBplus(root,input);
    for(const key of input)assert(bplusFind(root,key).found);
    for(const [low,high] of [[0,0],[2,5],[5,5],[8,4],[1,100],[39,50]]){
      assert.deepEqual(bplusRange(root,low,high).keys,input.filter(key=>key>=low&&key<=high).toSorted((a,b)=>a-b));
    }
  };
  for(const input of permutations([1,2,3,4,5,6])){check(input);count++;}assert.equal(count,720);
  const longer=Array.from({length:40},(_,i)=>i+1);
  for(const input of [longer,longer.toReversed(),longer.filter(k=>k%2).concat(longer.filter(k=>!(k%2)))])check(input);
});

// Trace stage occupancy from dependencies and stage timing, independently
// of the chapter's worked-out schedules.
function tracePipeline(program, { forward = true, sharedPort = false } = {}) {
  const rows = [];
  let pc = 0;
  let [id, ex, mem, wb] = [];
  while (program[pc] || id || ex || mem || wb) {
    const stall = Boolean(id?.read?.some(source => {
      const producer = [ex, mem, wb].find(instruction => instruction?.write === source);
      if (!producer) return false;
      if (!forward) return producer !== wb;
      return producer === ex && producer.load;
    }));
    const blockedPort = sharedPort && Boolean(mem?.load || mem?.store);
    const fetched = !stall && !blockedPort ? program[pc++] : undefined;
    const target = ex?.target;
    const taken = Number.isInteger(target);
    rows.push({ stages: [fetched, id, ex, mem, wb].map(i => i?.name ?? null), stall, blockedPort,
      flushed: taken ? [id?.name, fetched?.name].filter(Boolean) : [],
      writesMemory: mem?.store ? mem.name : null });
    const nextId = taken ? undefined : stall ? id : fetched;
    const nextEx = taken || stall ? undefined : id;
    [id, ex, mem, wb] = [nextId, nextEx, ex, mem];
    if (taken) pc = target;
  }
  return rows;
}

const computeAddress = { name: 'A', read: [2, 3], write: 1 };
const loadValue = { name: 'B', read: [1], write: 4, load: true };
const addValue = { name: 'C', read: [4, 6], write: 5 };
const unrelated = { name: 'D', read: [8, 9], write: 7 };
const cycleOf = (rows, instruction, stage) => rows.findIndex(row => row.stages[stage] === instruction) + 1;
const done = rows => rows.flatMap(row => row.stages[4] || []);

test('逐周期模拟复算转发、同拍先写后读和独立指令改排', () => {
  const original = [computeAddress, loadValue, addValue, unrelated];
  const useForwarding = tracePipeline(original);
  assert.equal(useForwarding.length, 9);
  assert.deepEqual(useForwarding[4].stages, ['D', 'C', null, 'B', 'A']);
  assert.equal(cycleOf(useForwarding, 'C', 2), 6);
  assert.equal(useForwarding.filter(row => row.stall).length, 1);
  const noForwarding = tracePipeline(original, { forward: false });
  assert.equal(noForwarding.length, 12);
  assert.equal(noForwarding.filter(row => row.stall).length, 4);
  assert.deepEqual(['A','B','C','D'].map(item => cycleOf(noForwarding,item,4)), [5,8,11,12]);
  const interleaved = tracePipeline([computeAddress, loadValue, unrelated, addValue]);
  assert.equal(interleaved.filter(row => row.stall).length, 0);
  assert.equal(interleaved.length, 8);
  const lesson = units.find(unit => unit.chapterId === 'cs-architecture-5');
  const expected = [cycleOf(useForwarding,'C',2), noForwarding.length, interleaved.length];
  assert.deepEqual(lesson.questions.map(q => q.choices[q.answer]), expected.map(cycle => '第'+cycle+'拍'));
});

test('分支重定向不让错误路径提交，端口冲突与数据等待能重叠', () => {
  const load = { name:'L', write:5, load:true };
  const branch = { name:'B', read:[5], target:4 };
  const store = { name:'S', store:true };
  const advance = { name:'U' };
  const taken = tracePipeline([load, branch, store, advance, { name:'T' }, { name:'V' }]);
  assert.equal(taken.length, 11);
  assert.equal(cycleOf(taken,'B',2), 5);
  assert.equal(cycleOf(taken,'T',0), 6);
  assert.deepEqual(taken[4].flushed, ['S','U']);
  assert.deepEqual(done(taken), ['L','B','T','V']);
  assert.equal(taken.some(row => row.writesMemory), false);
  const notTaken = tracePipeline([load, { name:'B',read:[5] },store,advance]);
  assert.equal(notTaken.length, 9);
  assert.equal(notTaken.some(row => row.writesMemory==='S'), true);
  const independent = [load,{name:'I'},{name:'J'},{name:'K'}];
  const onePort=tracePipeline(independent,{sharedPort:true});
  assert.equal(onePort.length,9);
  assert.equal(cycleOf(onePort,'K',0),5);
  assert.equal(tracePipeline(independent).length,8);
  const aluThenLoad = [computeAddress,loadValue,addValue,unrelated];
  const overlapped = tracePipeline(aluThenLoad, {sharedPort:true, forward:false});
  assert.equal(overlapped.filter(row => row.blockedPort && row.stall).length,1);
  assert.equal(overlapped.length,12);
  const lesson = units.filter(unit => unit.chapterId === 'cs-architecture-5')[1];
  assert.deepEqual(lesson.questions.map(q=>q.choices[q.answer]), [
    '作废 '+taken[4].flushed.join(' 和 '),
    '第'+taken.length+'拍，'+taken.length+'/'+done(taken).length,
    '第四条第'+cycleOf(onePort,'K',0)+'拍重试，属于结构冲突'
  ]);
});

test('两个流水线单元和六题保留课程、章节与图谱节点的双向入口', () => {
  const chapter = courses.find(course => course.id === 'cs-architecture').chapters.find(item => item.id === 'cs-architecture-5');
  const [data,control] = chapter.topics;
  assert.equal(data.id,'topic-cs-architecture-5-1');
  assert.equal(control.id,'topic-cs-architecture-5-2');
  assert(data.readingBefore.some(item => item.href.endsWith('/cs-architecture-3')));
  assert(control.readingBefore.some(item => item.href.endsWith('/cs-architecture-4')));
  assert(control.readingBefore.some(item => item.href.endsWith('/'+data.id)));
  const node = knowledge.find(item => item.id === chapter.concepts[0]);
  for(const topic of [data,control]){
    assert(node.topics.some(item => item.id === topic.id));
    for(let i=1;i<=3;i++){
      const question = questions.find(item => item.id === 'q-'+topic.id+'-'+i);
      assert.equal(question.courseId, 'cs-architecture');
      assert.equal(question.chapterId, chapter.id);
      assert.equal(question.concept, node.id);
    }
  }
});

test('左连接逐记录演算核对重复匹配、空键和错误谓词位置', () => {
  const tickets = [[1,'A'],[2,'A'],[3,'B'],[4,null],[5,'C']];
  const audits = [[11,'A','pass'],[12,'A','pass'],[13,'A','reject'],[14,'B','reject'],[15,null,'pass'],[16,'D','pass']];
  const join = rows => tickets.flatMap(([id,device])=>{
    const matches = rows.filter(([,key])=>key !== null && device === key);
    return matches.length ? matches.map(([audit,,status])=>[id,audit,status]) : [[id,null,null]];
  });
  const correct = join(audits.filter(([, ,status])=>status==='pass'));
  assert.deepEqual(correct.map(([id,audit])=>[id,audit]),[[1,11],[1,12],[2,11],[2,12],[3,null],[4,null],[5,null]]);
  assert.equal(Number(selected('database-query',0)),correct.length);
  const statusAfter = join(audits).filter(([,,status])=>status==='pass');
  assert.deepEqual(statusAfter.map(([id])=>id),[1,1,2,2]);
  const guessedFix = join(audits).filter(([,audit,status])=>audit===null||status==='pass');
  assert.equal(Number(selected('database-query',1).split(' ')[1]),tickets.find(([id])=>!guessedFix.some(([actual])=>actual===id))[0]);
  const added = join([...audits.filter(([, ,status])=>status==='pass'),[17,'B','pass']]);
  assert.equal(added.length,correct.length);
  assert.deepEqual(added.filter(([id])=>id===3),[[3,17,'pass']]);
  assert.match(selected('database-query',2),/复核 ID/);
});

test('用逐对遍历独立核对哈希连接输出，核算读写与不适合单轮的分区', () => {
  const build = ['A','A','A','B','C','D'];
  const probe = ['A','A','A','A','B','B','C','E'];
  const matches = build.flatMap((k,i)=>probe.flatMap((item,j)=>item===k?[[i,j]]:[]));
  assert.equal(build.length*probe.length,48);
  assert.equal(matches.length,Number(selected('cs-db-internals-join-plans',0)));
  assert.equal(new Set(matches.map(([,j])=>j)).size,7);
  const noHot = matches.filter(([i])=>build[i]!=='A');
  assert.equal(noHot.length,3);
  const partitionPages = [26,8,7,7];
  const buildPages = partitionPages.reduce((sum,pages)=>sum+pages,0);
  assert.equal(3*(buildPages+96),Number(selected('cs-db-internals-join-plans',1)));
  assert.equal(partitionPages.filter(pages=>pages>16).length,1);
  assert.match(selected('cs-db-internals-join-plans',2),/逐块匹配/);
});

test('数据库深入单元可从课程与图谱进入，旧章节及练习登记保留', () => {
  for (const chapterId of ['database-query','cs-db-internals-join-plans']) {
    const owner = courses.find(course=>course.chapters.some(ch=>ch.id===chapterId));
    const chapter = owner.chapters.find(ch=>ch.id===chapterId);
    const node = knowledge.find(row=>row.chapterId===chapterId);
    const topic = chapter.topics.find(unit=>unit.title===firstUnit(chapterId).title);
    assert.equal(topic.id,'topic-'+chapterId+'-1');
    assert.ok(node.topics.some(unit=>unit.id===topic.id));
    assert.ok(topic.readingBefore.some(reading=>reading.href.includes(topic.prerequisiteChapters[0])));
    const exercises = questions.filter(item=>item.id.startsWith('q-'+topic.id+'-'));
    assert.equal(exercises.length,3);
    assert.ok(exercises.every(item=>item.courseId===owner.id&&item.chapterId===chapterId&&item.concept===chapter.concepts[0]));
  }
});

const concurrencyChapter = 'cs-concurrent-locks-deadlock';
const concurrencyUnits = units.filter(unit => unit.chapterId === concurrencyChapter);
const answer = (unit, index) => unit.questions[index].choices[unit.questions[index].answer];

function traceWaits(start, owners, requests) {
  const visited = [];
  let current = start;
  while (current && !visited.includes(current)) {
    visited.push(current);
    current = owners.get(requests.get(current));
  }
  const loop = visited.indexOf(current);
  const cycle = loop < 0 ? [] : [...visited.slice(loop), current];
  return {visited, cycle};
}

test('按实际锁归属独立验证等待环、可解除等待链及多实例资源', () => {
  const unit = concurrencyUnits[0];
  const owners = new Map([[1,'甲'],[2,'乙'],[3,'丙']]);
  const requests = new Map([['甲',2],['乙',3],['丙',1]]);
  assert.equal(answer(unit,0),traceWaits('甲',owners,requests).cycle.join('→'));
  requests.delete('丙');
  const chain = traceWaits('甲',owners,requests);
  assert.deepEqual(chain.visited,['甲','乙','丙']);
  assert.deepEqual(chain.cycle,[]);
  assert.match(answer(unit,1),/可随丙释放而解除/);
  const permits = ['乙', null];
  assert.equal(permits.findIndex(owner => owner === null),1);
  assert.match(answer(unit,2),/不产生阻塞边/);
});

test('把活动、完成和已观察等待分开检验，并复算 FIFO 等待上界', () => {
  const unit = concurrencyUnits[1];
  const events = Array.from({length:4},()=>['取一','取一','试二','试二','释放','释放']).flat();
  assert.equal(events.length,24);
  assert.equal(answer(unit,0),events.filter(event => event === '完成').length + ' 项');
  const startsAt = [3,5,5].reduce((sum,time) => sum + time,0);
  assert.equal(answer(unit,1),startsAt + ' 秒后');
  const makeFuture = oldStartsAt => [{start:50},{start:150},{start:250},{start:oldStartsAt,queuedAt:0}];
  const observation = 300;
  for (const future of [makeFuture(301),makeFuture(Infinity)]) {
    assert.equal(future.filter(event => event.start <= observation).length,3);
    assert.equal(observation - future[3].queuedAt,300);
  }
  assert.match(answer(unit,2),/至少等了观察到的时长/);
});

test('等待与进展的两个小节连续可达，练习和图谱使用原有课程入口', () => {
  const course = courses.find(row => row.id === 'cs-concurrent');
  const chapter = course.chapters.find(row => row.id === concurrencyChapter);
  const node = knowledge.find(row => row.chapterId === concurrencyChapter);
  assert.equal(concurrencyUnits.length,2);
  for (const [index, unit] of concurrencyUnits.entries()) {
    const id = 'topic-' + concurrencyChapter + '-' + (index + 1);
    const topic = chapter.topics.find(row => row.id === id);
    assert.equal(topic.title,unit.title);
    assert.ok(node.topics.some(row => row.id === id));
    assert.ok(topic.readingBefore.some(row => row.href.includes(unit.prerequisiteChapters[0])));
    assert.equal(questions.filter(row => row.id.startsWith('q-' + id + '-') && row.courseId === course.id).length,3);
  }
});

function selectedTopic(chapterId, suffix) {
  return units.find(unit => unit.chapterId === chapterId && unit.title.includes(suffix));
}

test('以真实分段长度独立核对外存排序读写次数、段数和同键稳定性', () => {
  const unit = selectedTopic('cs-db-internals-join-plans','外存');
  function runCount(pages, buffers) {
    let segments = Array.from({length: Math.ceil(pages / buffers)}, (_, i) => Math.min(buffers, pages - i * buffers));
    const layout = [segments.length];
    let movement = segments.reduce((sum, size) => sum + size * 2, 0);
    while (segments.length > 1) {
      const next = [];
      for (let i = 0; i < segments.length; i += buffers - 1) {
        next.push(segments.slice(i, i + buffers - 1).reduce((sum, size) => sum + size, 0));
      }
      segments = next;
      layout.push(segments.length);
      movement += segments.reduce((sum, size) => sum + size * 2, 0);
    }
    return {layout, movement};
  }
  const four = runCount(25,4);
  assert.deepEqual(four.layout, [7,3,1]);
  assert.equal(answer(unit,0),four.movement + ' 次');
  assert.equal(answer(unit,1),runCount(25,6).layout.length + ' 轮');
  const records = ['30A','20A','20B','35B'];
  const ordered = records.toSorted((a,b) => parseInt(a)-parseInt(b));
  assert.equal(answer(unit,2),'先取 ' + ordered[0]);
});

test('统一访问日志能复算 FIFO 扩容异常和 LRU 栈包含关系', () => {
  const unit = selectedTopic('cs-os-working-set','FIFO');
  const trace = 'ABC DAB EAB CDE'.replaceAll(' ','');
  function replay(size, lru) {
    const arrivals = new Map();
    let faults = 0;
    const outcomes = [...trace].map((page,index) => {
      if (!arrivals.has(page)) {
        faults++;
        if (arrivals.size === size) {
          const first = [...arrivals].sort((a,b)=>a[1]-b[1])[0][0];
          arrivals.delete(first);
        }
        arrivals.set(page,index);
      } else if (lru) {
        arrivals.set(page,index);
      }
      return [...arrivals.keys()];
    });
    return {faults,outcomes};
  }
  const fifo3 = replay(3,false);
  const fifo4 = replay(4,false);
  assert.equal(answer(unit,0),fifo3.faults + ' 和 ' + fifo4.faults);
  assert.equal(answer(unit,1),fifo4.outcomes[5].find(page=>!fifo4.outcomes[6].includes(page)));
  const lru3 = replay(3,true);
  const lru4 = replay(4,true);
  assert.deepEqual([lru3.faults,lru4.faults],[10,8]);
  assert.ok(lru3.outcomes.every((pages,i)=>pages.every(page=>lru4.outcomes[i].includes(page))));
  assert.match(answer(unit,2),/包含/);
});

test('逐对核对同对象写访问，判断冲突方向和可用串行顺序', () => {
  const unit = selectedTopic('database-transaction','串行');
  function edges(operations) {
    return new Set(operations.flatMap(([transaction,object,access], index) => operations.slice(index+1)
      .filter(([later,target,mode]) => later !== transaction && object === target && (access==='w'||mode==='w'))
      .map(([later]) => transaction + '→' + later)));
  }
  const [ar, bw, br, aw] = [['甲','X','r'],['乙','X','w'],['乙','Y','r'],['甲','Y','w']];
  assert.equal(answer(unit,0),[...edges([ar,bw,br,aw])].join('和'));
  assert.deepEqual([...edges([ar,bw,aw,br])],['甲→乙']);
  assert.match(answer(unit,1),/^甲先/);
  assert.equal(edges([['甲','Z','r'],['乙','Z','r']]).size,0);
  assert.match(answer(unit,2),/不因/);
});

test('外存、缺页与串行化保留原章标识，并连接实际知识图谱与练习', () => {
  for (const [id,index] of [['cs-db-internals-join-plans',2],['cs-os-working-set',1],['database-transaction',1]]) {
    const course = courses.find(row => row.chapters.some(chapter=>chapter.id===id));
    const chapter = course.chapters.find(row=>row.id===id);
    const topicId = 'topic-' + id + '-' + index;
    const topic = chapter.topics.find(row=>row.id===topicId);
    assert.ok(topic.readingBefore.length);
    assert.ok(knowledge.find(row=>row.chapterId===id).topics.some(row=>row.id===topicId));
    assert.equal(questions.filter(row=>row.id.startsWith('q-' + topicId + '-') && row.chapterId === id).length,3);
  }
});
