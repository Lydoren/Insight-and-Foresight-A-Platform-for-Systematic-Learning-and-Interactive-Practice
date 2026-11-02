const rows=[
['complex','math','复数旋转',[['radius','模长',.5,3,.1,1,''],['angle','旋转角',-180,180,15,90,'°']], 'z=r(cosθ+i sinθ)',['x','y','modulus'],'math-complex'],
['series','math','收敛级数',[['ratio','公比',-.9,.9,.1,.5,'']], 'Sₙ=(1−rⁿ)/(1−r)',['sum','limit','error'],'math-analysis'],
['leastSquares','math','最小二乘拟合',[['noise','扰动幅度',-2,2,.1,1,'']], 'min Σ(yᵢ−axᵢ−b)²',['slope','intercept','sse'],'math-optimization'],
['linearProgram','math','线性规划',[['a','目标系数 a',.5,4,.5,3,''],['b','目标系数 b',.5,4,.5,2,'']], 'max ax+by；x,y≥0；x+y≤4；x+2y≤6',['x','y','value','optimum'],'math-optimization'],
['linkedList','cs','链表插入',[['value','插入值',0,99,1,25,''],['index','插入位置',0,3,1,1,'']], 'new.next=next；prev.next=new',['value','index','length'],'cs-sequences'],
['heap','cs','最小堆插入',[['value','插入值',0,99,1,9,'']], 'parent(i)=⌊(i−1)/2⌋',['minimum','value','step'],'cs-trees'],
['instruction','cs','指令周期',[['operand','加数',0,20,1,5,'']], 'ACC ← ACC + operand',['acc','pc','operand'],'cs-architecture'],
['paging','cs','虚拟地址转换',[['address','虚拟地址',0,16383,1,5000,'B']], 'PA=frame×1024+offset',['page','offset','frame','physical'],'cs-memory']];
export const tactileMathCsDefinitions=Object.fromEntries(rows.map(([id,subject,label,fields,formula,metrics,courseId])=>[id,{subject,label,fields,formula,metrics:metrics.map(k=>[k,({x:'实部 / x',y:'虚部 / y',modulus:'模长',sum:'部分和',limit:'极限',error:'误差',slope:'最优斜率',intercept:'最优截距',sse:'当前残差平方和',value:'当前值',optimum:'最优值',index:'位置',length:'节点数',minimum:'根节点',step:'步骤',acc:'累加器',pc:'程序计数器',operand:'操作数',page:'页号',offset:'偏移',frame:'页框',physical:'物理地址'})[k]||k]),courseId,intro:`通过逐步演示观察${label}。`,assumption:id==='paging'?'16页虚拟内存，页大小1024字节，固定一对一页表，无缺页。':id==='leastSquares'?'固定五个横坐标，扰动关于中心对称；播放从零系数逐渐到最优拟合。':id==='linearProgram'?'有限二维凸多边形，逐个检查四个顶点；目标系数为正。':'确定性教学模型，播放步骤表示算法或构造过程。',guide:'先预测下一步，再逐步播放；改变参数后比较结果。'}]));

const bindings={complex:'math-complex-1',series:'math-complex-4',leastSquares:'math-optimization-5',linearProgram:'math-optimization-3',linkedList:'cs-sequences-3',heap:'cs-trees-4',instruction:'cs-architecture-2',paging:'cs-memory-2'};
for(const [id,chapterId] of Object.entries(bindings)){tactileMathCsDefinitions[id].chapterId=chapterId;tactileMathCsDefinitions[id].courseId=chapterId.replace(/-\d+$/, '');}
const pedagogy={
complex:['模长0.5至3，角度−180°至180°；60步只改变辐角，保持模长。','先设90°预测实虚部，再播放；比较180°和−180°终点，检查模长是否改变。'],
series:['公比限定−0.9至0.9，首项为1，显示1至31项；绝对值小于1保证收敛。','比较公比0.5与−0.5的部分和；负公比为何交替逼近？把绝对值调大后观察误差变化。'],
leastSquares:['固定五个横坐标−2至2，纵坐标为2x+1加对称扰动；残差沿纵轴计算。播放插值系数至OLS解，不表示迭代优化算法。','将扰动调到0并播放到末步，检查SSE=0；调到1时比较纵向残差平方和，确认斜率仍为2。'],
linearProgram:['x,y≥0，x+y≤4，x+2y≤6；可行域四顶点固定，a和b均为正。枚举顶点求最大值，可能有并列最优点。','逐个顶点比较目标值；调节a、b让最优顶点改变。a=b时检查整条边是否也达到相同最优值。'],
linkedList:['原链表为10→20→30，索引0至3表示插入位置；三阶段演示创建、后继连接、前驱连接。头插需更新head。','在索引0和3分别插入，检查头尾边界；预测新节点next指向谁，再播放到最终链表。'],
heap:['固定初始小顶堆12,18,25,30,40,36,50；新值追加末尾后仅沿父路径上浮，父节点≤子节点。','分别插入0和99，比较交换步数；对最终每个非根节点检查父节点是否更小或相等。'],
instruction:['单条ADD教学指令，累加器初值7，PC初值100；四阶段取指、译码、读操作数、执行写回。PC以指令为单位加1。','单步查看ACC在写回前是否保持7；把操作数改为0或20，预测最终ACC和PC。'],
paging:['虚拟地址0至16383，页大小1024字节，16页固定一对一驻留页表；不模拟TLB、缺页或权限检查。','比较地址1023和1024，检查跨页时页号与偏移；验证物理地址除以1024的余数等于原偏移。']};
for(const [id,[assumption,guide]] of Object.entries(pedagogy))Object.assign(tactileMathCsDefinitions[id],{assumption,guide});

const introductions={complex:'转动复数，观察实部、虚部与模长的关系。',series:'逐项相加，观察部分和怎样接近极限。',leastSquares:'移动拟合直线，比较每个样本的残差。',linearProgram:'沿可行域比较顶点，寻找目标值最大的方案。',linkedList:'插入一个节点，观察指针应该按什么顺序连接。',heap:'把新值加入堆，再沿父节点方向调整位置。',instruction:'跟随一条加法指令，查看数据怎样进入处理器。',paging:'拆分虚拟地址，通过页表得到物理地址。'};
for(const [id,intro] of Object.entries(introductions))tactileMathCsDefinitions[id].intro=intro;
