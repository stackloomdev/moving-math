// Descriptions, explanations and references for the public lesson URLs.
// The interactive gallery keeps its own short captions in demos/index.js.
const mathWorld = name => 'https://mathworld.wolfram.com/' + name + '.html'

export const topics = {
  fourier: {
    en: {
      name: 'Draw your name with a Fourier series',
      description: 'Type a name in English or Chinese. Change the number of rotating circles per outline and watch a Fourier series trace the letters.',
      answer: 'A Fourier series adds rotating vectors. Draw each vector as a hand turning around a circle, then put the hands tip to tail. The last tip draws the letter. Here each closed outline is sampled at 900 points.',
      experiment: 'Type “数学” and compare 10 circles with 100. The largest circles come first. Small circles add finer turns, even when their rings are too small to see.',
    },
    zh: {
      name: '用傅里叶级数画出你的名字',
      description: '输入中文或英文名字，调节每条轮廓的圆数，观察傅里叶级数怎样用一串旋转的圆描出笔画。',
      answer: '把一个字的轮廓看成笔尖走过的闭合路径。程序沿每条轮廓取 900 个采样点，用离散傅里叶变换把运动拆成一组旋转的向量。把向量首尾相接，最后的笔尖就能近似画出这个字。',
      experiment: '输入“数学”，先用 10 个圆，再用 100 个。程序优先选半径较大的圆。很小的圆环会省略绘制，但仍参与计算，能让笔画转角更细致。',
    },
    reference: mathWorld('FourierSeries'),
  },
  julia: {
    en: {
      name: 'Julia sets and the Mandelbrot map',
      description: 'Drag the complex parameter c and explore Julia sets. Follow the red dot on the Mandelbrot map as the fractal changes.',
      answer: 'Start at a point z, square it, add c and repeat. The starting points that stay bounded form the filled Julia set for that c. Its boundary is the Julia set. The colors outside record how quickly points escape.',
      experiment: 'Drag the red dot from inside the Mandelbrot set to the outside. The filled Julia set changes from one connected set to disconnected pieces. Tiny gaps can be hard to see at this scale.',
    },
    zh: {
      name: '朱利亚集与曼德博集',
      description: '拖动画面改变复数参数 c，在曼德博集小地图中跟踪红点，观察朱利亚集的分形边界怎样改变。',
      answer: '从一个复数 z 出发，反复把它平方再加上 c。固定 c 时，让数列保持有界的所有起点组成填充朱利亚集。它的边界就是朱利亚集。外侧的颜色反映各点逃逸的快慢。',
      experiment: '拖动画面，让小地图的红点从曼德博集内部移到外面。填充朱利亚集会从连成一体变为分离的碎片。有限的屏幕分辨率可能看不清很小的间隙。',
    },
    reference: mathWorld('JuliaSet'),
  },
  sunflower: {
    en: {
      name: 'Why sunflowers turn about 137.5°',
      description: 'Compare the golden angle with a turn of 144°. Change the seed count to see why five spokes appear in this sunflower model.',
      answer: 'Each seed turns through the same angle α and sits a little farther from the center. The golden angle is 180(3 − √5)°, about 137.508°. It is an irrational fraction of a turn, so no two seeds fall on exactly the same ray in the ideal model.',
      experiment: 'Set the turn to 144°. Five steps make two full turns, so the seeds form five spokes. Reset to the golden angle and look for spirals. The display rounds it to 137.51°.',
    },
    zh: {
      name: '向日葵的黄金角为什么约为 137.5°？',
      description: '调节种子的数量和转角，对比黄金角与 144° 的排列，看看向日葵模型里的螺旋怎样变成五条射线。',
      answer: '每放一颗种子，方向就转过固定的角度 α，离中心也更远一点。黄金角为 180(3 − √5)°，约 137.508°。它占一整圈的比例是无理数，所以理想模型中种子的方向不会精确重复。',
      experiment: '调到 144°，五步正好转两圈，种子便排成五条射线。点“回到黄金角”再看螺旋。界面把黄金角四舍五入显示为 137.51°。',
    },
    reference: mathWorld('GoldenAngle'),
  },
  hopf: {
    en: {
      name: 'Linked circles in the Hopf fibration',
      description: 'Rotate a projection of the three-sphere in four dimensions. Trace two linked circles of the Hopf fibration from different angles.',
      answer: 'The Hopf map sends the three-sphere in four-dimensional space to the ordinary sphere. All points sent to one destination form a circle called a fiber. Each pair of distinct fibers is linked once.',
      experiment: 'Slow the rotation to zero, show fewer rings and drag to look around. Where two curves seem to cross on the screen, a different viewpoint reveals which one passes in front.',
    },
    zh: {
      name: '霍普夫纤维化与相扣的圆环',
      description: '转动四维空间中三维球面的投影，从多个视角观察霍普夫纤维化中两两相扣的圆环。',
      answer: '霍普夫映射把四维空间里的三维球面映到普通球面。映到同一个点的所有原像构成一个圆，称为一条纤维。任意两条不同的纤维恰好相扣一次。',
      experiment: '把四维转速调到零，减少显示的圆环，拖动画面换个角度看。屏幕上看似相交的两条线，换个视角就能分辨前后。',
    },
    reference: mathWorld('HopfMap'),
  },
  pendulum: {
    en: {
      name: 'Double pendulums and chaos',
      description: 'Release a group of double pendulums with nearly equal starting angles. Adjust the initial spread to explore chaotic motion.',
      answer: 'A double pendulum has two connected arms. In chaotic motion, a tiny change in a starting angle can grow into a large separation. Every pendulum follows the same equations, but a small measurement error can limit how far ahead we can predict its path.',
      experiment: 'Drag to set a starting angle and release. Try a smaller spread, then release again. Watch when the colors separate. The time depends on the starting position.',
    },
    zh: {
      name: '双摆为什么会出现混沌？',
      description: '一起释放起始角度相近的双摆，调节初始角度差，观察混沌运动怎样放大微小的差别。',
      answer: '双摆由两段相连的摆组成。进入混沌运动时，起始角度的微小差异可能变成很大的位置差异。每个摆都遵循同一组方程，但初始测量的一点误差就能影响长期预测。',
      experiment: '拖到一个角度后松手，观察颜色何时散开。把起始角度差调小，再次释放。换一个初始姿势，轨迹分离所需的时间也会改变。',
    },
    reference: 'https://www.myphysicslab.com/pendulum/double-pendulum-en.html',
  },
  turing: {
    en: {
      name: 'Reaction–diffusion and Turing patterns',
      description: 'Paint on a Gray–Scott reaction–diffusion simulation. Switch between spots, a maze and coral to see how patterns grow.',
      answer: 'The Gray–Scott model tracks two concentrations across a grid. A local reaction changes their amounts while diffusion spreads them at different rates. Small differences can grow into patterns without a drawing of the final shape.',
      experiment: 'Select Leopard and paint a short stroke. Repeat with Maze. Compare how the marks break into spots or stretch into bands when the feed and removal rates change.',
    },
    zh: {
      name: '反应扩散与图灵斑图',
      description: '在 Gray–Scott 反应扩散模拟中涂画，切换豹纹、迷宫和珊瑚，观察斑点与条纹怎样生长。',
      answer: 'Gray–Scott 模型在网格上跟踪两种物质的浓度。局部反应改变各自的数量，扩散则让它们以不同速度向周围散开。细微的差别可以逐渐长成有规律的图案。',
      experiment: '选择“豹纹”，画一小笔。再换成“迷宫”试一次。改变供给和消耗参数后，观察痕迹如何分裂成斑点或拉长成条纹。',
    },
    reference: 'https://mrob.com/pub/comp/xmorphia/',
  },
  hyperbolic: {
    en: {
      name: 'Hyperbolic tilings in the Poincaré disk',
      description: 'Explore a Poincaré disk tiling. Drag a tile toward the center and compare hyperbolic triangles, squares and heptagons.',
      answer: 'In the Poincaré disk a short step on the screen represents more hyperbolic distance near the edge. Equal tiles look smaller there. The distance along a radius grows without bound as you approach the rim.',
      experiment: 'Drag a small tile toward the center. It appears to grow. Choose seven sides and count three tiles at a vertex, then try squares and count five.',
    },
    zh: {
      name: '庞加莱圆盘里的双曲平铺',
      description: '在庞加莱圆盘里拖动双曲平铺，比较三角形、正方形和七边形，观察边缘的小块移到中央后怎样变化。',
      answer: '在庞加莱圆盘里，越靠近边缘，屏幕上同样短的一步代表的双曲距离就越长。大小相同的砖块因此看上去越来越小。沿半径接近圆周时，双曲距离趋于无穷。',
      experiment: '把一块小砖拖到中间，看它如何变大。选择七边形，数一数每个顶点有三块砖相遇。换成四边形，同一个顶点可以围上五块。',
    },
    reference: mathWorld('PoincareHyperbolicDisk'),
  },
  descent: {
    en: {
      name: 'Gradient descent, momentum and Adam',
      description: 'Drop balls on a loss surface and compare the paths of gradient descent, momentum and Adam in an interactive 3D model.',
      answer: 'Gradient descent takes a step opposite the local gradient of a loss function. Momentum carries some of the previous motion into the next step. Adam uses moving averages of gradients and squared gradients to adjust steps along each axis.',
      experiment: 'Drop balls near a ridge. Compare the white, pink and navy trails. Starting positions vary slightly, so use the trails to study paths rather than to rank the methods by speed.',
    },
    zh: {
      name: '梯度下降、动量法与 Adam',
      description: '在三维损失曲面上放下小球，对比梯度下降、动量法和 Adam 的行进路径，观察它们怎样经过山谷。',
      answer: '梯度下降沿着损失函数在当前位置的负梯度方向走一步。动量法把上一步的部分运动保留下来。Adam 根据梯度和梯度平方的移动平均值，分别调整各个方向的步长。',
      experiment: '在山脊附近放下小球，对比白色、粉色和深蓝色的轨迹。各球起点有轻微的随机差异，这个演示适合观察路径，不能据此判断哪种方法总是更快。',
    },
    reference: 'https://arxiv.org/abs/1412.6980',
  },
  complex: {
    en: {
      name: 'Complex functions and domain coloring',
      description: 'Drag zeros and poles of a complex function. Use domain coloring to follow changes in argument and magnitude around each point.',
      answer: 'Domain coloring gives each input a color based on the function value. Here hue encodes its angle, or argument, and bands of light and dark show changes in magnitude. White dots mark zeros and black dots mark poles.',
      experiment: 'Follow a small loop around a single white dot and then a black one, going the same way both times. Around an isolated simple pole, the colors run in reverse order compared with a simple zero.',
    },
    zh: {
      name: '复函数着色中的零点与极点',
      description: '拖动复函数的零点和极点，通过定义域着色观察辐角与模的变化，比较黑白圆点周围的颜色顺序。',
      answer: '定义域着色把函数值变成输入平面上的颜色。图中的色相表示函数值的方向，也就是辐角。明暗条纹表示模的变化。白点标记零点，黑点标记极点。',
      experiment: '沿同一方向分别绕一个白点和一个黑点走一小圈，每次只围住一个点。比较单零点和单极点周围的颜色，绕行的色序正好相反。',
    },
    reference: 'https://complex-analysis.com/content/domain_coloring.html',
  },
  derivative: {
    en: {
      heading: 'A derivative is how tilted the snowboard is',
      name: 'Derivatives and tangent slopes on a snowboard',
      description: 'Ride a snowboard and move a flag to see how secant slopes approach a derivative. Try six interactive steps, then test what happens at a sharp corner.',
      answer: 'Where a function is differentiable, its derivative is the slope of the tangent to its graph. On a hill shaped like y = x², put the rider at x = 1 and a flag at 1 + h.',
      experiment: 'For h ≠ 0, the slope of the rope is ((1 + h)² − 1) / h = 2 + h. In step three, h shrinks from 1 to 0.001 and the slope falls from 3 to 2.001. The limit is 2. At the corner of y = |x| the slopes from the left and right are −1 and 1, so there is no derivative there.',
    },
    zh: {
      heading: '导数，就是滑雪板有多斜',
      name: '导数是什么？用滑雪板理解切线斜率',
      description: '拖动滑雪者和旗子，看割线如何靠近切线。用六步互动课算出 x² 在 x = 1 处的导数，再试试绝对值函数的尖角。',
      answer: '函数在一点可导时，导数就是曲线在这里的切线斜率。在 y = x² 的雪坡上，滑雪者站在 x = 1 处，把旗子插在 1 + h 处。',
      experiment: '当 h ≠ 0，绳子的斜率为 ((1 + h)² − 1) / h = 2 + h。第三步中，h 从 1 缩小到 0.001，斜率从 3 变成 2.001。令 h 趋近于 0，斜率趋近于 2。换成 y = |x|，原点处左右斜率分别是 −1 和 1，因此这里没有导数。',
    },
    reference: 'https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative',
  },
}
