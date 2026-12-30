// Descriptions, explanations and references for the public lesson URLs.
// The interactive gallery keeps its own short captions in demos/index.js.
const mathWorld = name => 'https://mathworld.wolfram.com/' + name + '.html'

export const topics = {
  planets: {
    en: {
      name: 'Why planets move in ellipses',
      description: 'Smash a planet made of thousands of marbles. Every piece runs on its own ellipse around the sun, and after exactly one year the planet is whole again.',
      answer: 'Gravity fades with the square of the distance. Under exactly that law, every path that cannot escape is an ellipse with the sun at one focus, and the time for one round depends only on the energy. All pieces here have the same energy per kilogram, so they need the same year and meet again. Bertrand proved in 1873 that only one other law closes every loop: a pull that grows in step with the distance, like that of a spring.',
      experiment: 'Move the slider from 2 to 2.1. Every loop turns a little further with each round, and the planet never comes back together. Then return to the square and wait one year. The real Mercury also misses its old track by a hair. Newton’s law could not explain the last bit of that, Einstein’s theory could.',
    },
    zh: {
      name: '行星为什么走椭圆？',
      description: '炸碎一颗由几千颗小球拼成的行星，每块碎片各走各的椭圆绕太阳一圈，正好一年后又拼成原来的样子。',
      answer: '引力按距离的平方变弱。正是在这条规律下，凡是逃不走的物体，走的都是椭圆，太阳在其中一个焦点上，绕一圈的时间只由能量决定。这里每块碎片单位质量的能量都一样，所以一年的长短相同，会在同一刻重聚。1873 年，伯特兰证明：能让所有轨道都首尾相接的规律只有两种，另一种是像弹簧那样，拉力与距离成正比。',
      experiment: '把滑块从 2 拨到 2.1：每绕一圈，椭圆就转过去一点，行星再也拼不回来。再点“回到平方”，等上一年。真实的水星每圈也会偏一点点，其中最后一小部分牛顿的引力解释不了，爱因斯坦的理论才算对。',
    },
    reference: 'https://en.wikipedia.org/wiki/Bertrand%27s_theorem',
  },
  sky: {
    en: {
      name: 'Why the sky is blue and sunsets are red',
      description: 'Drag the sun down to the sea and watch blue light get lost on its way through the air. Then take the air away and see what is left of the sky.',
      answer: 'Air molecules scatter light of short wavelength much more than light of long wavelength: the strength goes with 1/λ⁴. Blue at 450 nm is scattered about 4.35 times as strongly as red at 650 nm, so blue comes at you from the whole sky. Violet is scattered even more, but sunlight has less of it and our eyes are less sensitive to it. Close to the horizon the light crosses far more air. In this simplified model 2% of the direct blue light still arrives, and 41% of the red.',
      experiment: 'Choose noon and take the air away step by step. The sky turns black and the sun stays white, as astronauts see it on the Moon. Now let the sun set without air: the sunset has gone too.',
    },
    zh: {
      name: '天为什么是蓝的？',
      description: '把太阳拖到海面，看蓝光怎样在半路上被空气打散，天色从蓝变红。再抽走空气，看看天空还剩什么颜色。',
      answer: '空气分子更容易打散波长短的光，强弱与波长的四次方成反比。450 纳米的蓝光被打散的程度，约是 650 纳米红光的 4.35 倍，所以整片天空都在向你送来蓝光。紫光散得更厉害，但阳光里紫光较少，眼睛对它也不敏感。太阳靠近地平线时，光要穿过厚得多的空气。在这个简化模型里，直射的蓝光只剩约 2%，红光还剩约 41%。',
      experiment: '选“正午”，把空气一点点抽走：天黑了，太阳还是白的，宇航员在月球上看到的就是这样。再让没有空气的太阳落下去，晚霞也不见了。',
    },
    reference: 'https://en.wikipedia.org/wiki/Rayleigh_scattering',
  },
  doors: {
    en: {
      name: 'The Monty Hall problem: should you switch doors?',
      description: 'Pick a door and watch all three equally likely games at once. Count the cars and see why switching wins two times out of three.',
      answer: 'Your first pick is right with a chance of 1/3, and nothing the host does afterwards changes that. The host knows where the car is and always opens a door you did not pick, with a goat behind it. So whenever your first pick was wrong, with a chance of 2/3, the door that is left hides the car. This holds only if the host always opens a door and always lets you switch.',
      experiment: 'Try all three doors as your first pick. The games change, the count does not: one win for staying, two for switching. Then imagine 100 doors, and a host who opens 98 with goats. Would you still keep your first pick?',
    },
    zh: {
      name: '三门问题：换门真的更好吗？',
      description: '随手选一扇门，三种机会相等的开局同时演给你看。数一数赢到的车，看看为什么换门能赢三分之二。',
      answer: '你第一次选中车的机会是 1/3，主持人后来做什么都改变不了这一点。主持人知道车在哪，总会打开一扇你没选、后面是羊的门。所以只要你一开始选错了，这有 2/3 的可能，剩下的那扇门后一定是车。前提是主持人每次都会开门，也每次都让你换。',
      experiment: '把三扇门轮流选一遍：每局都不一样，数出来的结果却不变，不换赢一次，换门赢两次。再想象有 100 扇门，主持人打开了 98 扇有羊的，你还会守着第一次选的那扇吗？',
    },
    reference: mathWorld('MontyHallProblem'),
  },
  rainbow: {
    en: {
      name: 'Why rainbows are curved',
      description: 'Walk around a rainbow in 3D. See why raindrops at about 42° form a cone, why the bow is round and where its lower half went.',
      answer: 'Sunlight enters a raindrop, is reflected once at the back and leaves again. Red light comes back at most about 42.3° off the way it came, and most of it close to that angle. All drops at the same angle from the line through the sun and your head lie on a cone whose tip is your eye, so they appear as part of a circle.',
      experiment: 'Drag sideways until the bow turns into a cone. Then move the slider to the right. With no ground in the way, the arc closes into a full circle. From an airplane you can sometimes see one.',
    },
    zh: {
      name: '彩虹为什么是弯的？',
      description: '在三维画面里绕着彩虹走一圈，看清约 42° 方向的雨滴怎样围成圆锥，弧形从何而来，下半圈又去了哪里。',
      answer: '阳光进入雨滴，在背面反射一次再射出来。红光最多偏开约 42.3°，大部分都集中在这个角度附近。太阳和你的头连成一条线，与这条线夹角相同的雨滴都在同一个圆锥面上，锥尖是你的眼睛，所以看起来是圆弧。',
      experiment: '往旁边拖，直到彩虹变成圆锥。再把滑块拉到右边，没有地面挡着，圆弧就合成一整圈。坐飞机时有机会看到这样的彩虹。',
    },
    reference: 'https://en.wikipedia.org/wiki/Rainbow',
  },
  primes: {
    en: {
      name: 'Patterns in the primes: eight lanes of 30',
      description: 'Wind the whole numbers into a spiral and twist it. With 30 numbers to a turn, all primes after 5 fall into 8 straight lanes.',
      answer: 'Every whole number can be written as 30k + r. If r shares a factor with 30, the number is divisible by 2, 3 or 5. That leaves 8 remainders: 1, 7, 11, 13, 17, 19, 23 and 29. All primes larger than 5 have one of them, which makes 8 lanes.',
      experiment: 'Twist to 30 and then to 31. Next, let chance pick the black balls and try to line them up. No twist works, because there is no divisibility behind them.',
    },
    zh: {
      name: '质数有规律吗？每圈 30 个数的 8 条直线',
      description: '把整数绕成螺旋再拧一拧：每圈正好 30 个数时，5 以后的质数全部落在 8 条直线上，多一个少一个都会散开。',
      answer: '任何整数都能写成 30k + r。如果 r 和 30 有公因数，这个数就能被 2、3 或 5 整除。剩下的余数只有 1、7、11、13、17、19、23、29 这 8 个，大于 5 的质数只能落在其中，于是排成 8 条直线。',
      experiment: '先拧到 30，再拧到 31 比较。然后把黑球换成随机挑的，再试着让它们排齐。背后没有整除关系，怎么拧都排不成。',
    },
    reference: mathWorld('DirichletsTheorem'),
  },
  slide: {
    en: {
      name: 'The brachistochrone: why a curved slide is faster',
      description: 'Race marbles down 41 slides and draw your own. See why the fastest path between two points is a cycloid and not a straight line.',
      answer: 'A marble that starts steeply picks up speed early and keeps it for the rest of the way. That saves more time than the longer path costs, up to a point. Without friction the fastest curve is an arc of a cycloid, the path of a point on the rim of a rolling wheel.',
      experiment: 'Choose just two slides and watch the finish: 1.14 seconds against 1.43 on a slide two meters high. Then draw your own and try to beat the yellow one.',
    },
    zh: {
      name: '最速降线：为什么弯滑梯比直的快？',
      description: '让弹珠从 41 条滑梯上同时出发，再画一条自己的，看看两点之间最快的路线为什么是摆线，不是直线。',
      answer: '开头陡，弹珠很早就有了速度，后面一路都用得上。路虽然长一些，省下的时间更多，但挖得太深又会吃亏。没有摩擦时，最快的曲线是一段摆线，也就是轮子滚动时，轮边上一点走过的路线。',
      experiment: '选“只看两条”，看终点的时间：两米高的滑梯，弯的 1.14 秒，直的 1.43 秒。再画一条自己的，试试能不能赢过黄色那条。',
    },
    reference: mathWorld('BrachistochroneProblem'),
  },
  honeycomb: {
    en: {
      name: 'Why honeycombs are hexagonal',
      description: 'Squeeze round cells until they turn into hexagons. Compare how much wax triangles, squares and hexagons need for rooms of the same size.',
      answer: 'Only three regular polygons fill a plane on their own: triangles, squares and hexagons. For rooms of the same area, squares need about 7.5% more wall than hexagons, and triangles about 22% more. In 1999 Thomas Hales proved that no division of the plane into equal areas needs less wall than hexagons.',
      experiment: 'Press the buttons for triangles and squares and read the extra wax. Then drag the bee through the comb. Rooms with five or seven walls appear, and vanish again as the wax settles. How real bees do it is still debated.',
    },
    zh: {
      name: '蜂巢为什么是六边形？',
      description: '把圆形的小房间挤到一起，看它们怎样变成六边形，再比一比同样大的三角形、正方形和六边形房间各要多少蜡。',
      answer: '能单独铺满平面的正多边形只有三角形、正方形和六边形。房间一样大时，正方形比六边形多用约 7.5% 的墙，三角形多用约 22%。1999 年，托马斯·黑尔斯证明：把平面分成面积相等的小块，没有哪种分法用的墙比六边形更少。',
      experiment: '点“三角形”和“正方形”，看看各多费多少蜡。再拖着小蜜蜂穿过蜂巢，会冒出五面墙、七面墙的房间，蜡慢慢理顺后又会消失。真蜜蜂怎么做到的，至今还有争论。',
    },
    reference: mathWorld('HoneycombConjecture'),
  },
  pagerank: {
    en: {
      name: 'How PageRank works',
      description: 'Send 6,500 marbles clicking through 13 web pages. Aim one link at another page and watch PageRank turn an unknown page into a star.',
      answer: 'Imagine visitors who click a random link on the page they are on and, 15% of the time, jump to any page instead. After a while the share of visitors on each page stops changing. That share is its PageRank. A link from a crowded page is worth more, because more visitors follow it.',
      experiment: 'Drag the thickest stream to a page with 1%. Then press “Start over” and set the random jumps to 0%. Two pages that link to each other swallow everyone.',
    },
    zh: {
      name: 'PageRank 是怎么给网页排名的？',
      description: '6500 颗弹珠在 13 个网页之间随机点链接。改变一条链接的去向，看 PageRank 怎样让一个没人看的网页变红。',
      answer: '想象一群访客：每次随机点当前网页上的一条链接，有 15% 的可能改为随便跳到一个网页。过一段时间，各个网页上的人数比例就不再变化，这个比例就是 PageRank。人多的网页给出的链接更值钱，因为会有更多人点过去。',
      experiment: '把最粗的那股弹珠拖到只有 1% 的网页上。再点“重新开始”，把随机跳转调到 0%：互相链接的两个网页会吞掉所有人。',
    },
    reference: 'https://en.wikipedia.org/wiki/PageRank',
  },
  birthday: {
    en: {
      name: 'The birthday paradox',
      description: 'Each balloon is a party that bursts when two guests share a birthday. Watch half of them go at guest 23, then blow up one of your own.',
      answer: 'Multiply the chances that each new guest misses all earlier birthdays: 364/365, 363/365 and so on. With 23 guests the product falls to 49.3%, so a match has a chance of 50.7%. What counts is the number of pairs, and 23 people make 253 of them. This assumes that all days are equally likely.',
      experiment: 'Switch to “one matches you”. With the same 23 guests only about 6% of the balloons burst, because now there are 22 comparisons and not 253.',
    },
    zh: {
      name: '生日悖论：23 个人为什么就过半？',
      description: '每个气球是一场派对，有两位客人同一天生日就爆。看第 23 位客人进门时一半气球爆掉，再亲手吹一个。',
      answer: '把每位新客人都避开前面所有生日的机会乘起来：364/365、363/365……到第 23 位，乘积降到 49.3%，所以有人同一天生日的可能是 50.7%。关键在于配对的数目，23 个人能配成 253 对。这里假设每一天出生的可能都一样。',
      experiment: '切换到“有人和你”。同样 23 位客人，只有约 6% 的气球会爆，因为这时只比较 22 次，不是 253 次。',
    },
    reference: mathWorld('BirthdayProblem'),
  },
  eigenvectors: {
    en: {
      name: 'What an eigenvector looks like',
      description: 'Push a disk of beads through a 2×2 matrix. Find the directions that keep their line, and watch both eigenvectors meet and disappear.',
      answer: 'A matrix moves most arrows off the line they point along. An eigenvector stays on its line and only gets longer, shorter or flipped. The factor is its eigenvalue: Av = λv. A rotation turns every direction, so it has no real eigenvector.',
      experiment: 'Drag the slider from right to left. The two white chains close like scissors, become one at zero and then vanish. Below zero every direction is turned the same way.',
    },
    zh: {
      name: '特征向量长什么样？',
      description: '用一个 2×2 矩阵推动一盘珠子，找出始终留在自己直线上的方向，看两个特征向量怎样合拢、消失。',
      answer: '矩阵会把大多数箭头推离原来的直线。特征向量留在自己的直线上，只会变长、变短或者掉头。变化的倍数就是特征值：Av = λv。旋转会让每个方向都转过去，所以没有实特征向量。',
      experiment: '把滑块从右往左拉。两条白色珠链像剪刀一样合拢，到 0 时并成一条，再往左就消失了。小于 0 时，所有方向都往同一边转。',
    },
    reference: mathWorld('Eigenvector'),
  },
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
