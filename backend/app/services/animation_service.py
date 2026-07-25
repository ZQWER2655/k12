import json
import random
from typing import Dict, List, Any
from fastapi import HTTPException
from app.core.maas_client import yuanjing_client
from app.core.config import settings

ANIMATIONS = [
    {
        "id": "bubble-sort",
        "title": "冒泡排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "description": "通过重复遍历数组，比较相邻元素并交换，使较大元素逐渐'冒泡'到数组末尾",
        "difficulty": "easy",
        "grade_level": "初中",
        "duration": 30,
        "tags": ["排序", "基础算法", "数组"],
        "steps": [
            {"step": 1, "text": "从数组第一个元素开始，依次比较相邻的两个元素"},
            {"step": 2, "text": "如果左边的元素大于右边的元素，就交换它们的位置"},
            {"step": 3, "text": "继续向后比较，直到遍历完整个数组"},
            {"step": 4, "text": "每一轮遍历后，最大的元素会'冒泡'到数组末尾"},
            {"step": 5, "text": "重复上述过程，直到没有需要交换的元素"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "selection-sort",
        "title": "选择排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "description": "每次从未排序部分选出最小元素，放到已排序部分的末尾",
        "difficulty": "easy",
        "grade_level": "初中",
        "duration": 30,
        "tags": ["排序", "基础算法", "数组"],
        "steps": [
            {"step": 1, "text": "在未排序部分找到最小元素"},
            {"step": 2, "text": "将最小元素与未排序部分的第一个元素交换"},
            {"step": 3, "text": "已排序部分扩大一个位置"},
            {"step": 4, "text": "重复上述过程，直到所有元素都已排序"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "insertion-sort",
        "title": "插入排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "description": "将每个元素插入到已排序部分的正确位置",
        "difficulty": "easy",
        "grade_level": "初中",
        "duration": 30,
        "tags": ["排序", "基础算法", "数组"],
        "steps": [
            {"step": 1, "text": "将第一个元素视为已排序"},
            {"step": 2, "text": "取出下一个元素，在已排序部分从后向前扫描"},
            {"step": 3, "text": "如果已排序元素大于当前元素，则向后移动"},
            {"step": 4, "text": "找到合适位置，插入当前元素"},
            {"step": 5, "text": "重复直到所有元素都插入完毕"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "quick-sort",
        "title": "快速排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "description": "选择基准元素，将数组分为两部分，递归排序",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 45,
        "tags": ["排序", "高效算法", "递归"],
        "steps": [
            {"step": 1, "text": "选择一个基准元素（通常是最后一个元素）"},
            {"step": 2, "text": "将小于基准的元素放到左边，大于基准的放到右边"},
            {"step": 3, "text": "基准元素到达最终位置"},
            {"step": 4, "text": "递归对左右两部分分别进行快速排序"},
            {"step": 5, "text": "直到每部分只有一个元素"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "merge-sort",
        "title": "归并排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "viz": "merge",
        "description": "采用分治思想，将数组不断二分至最小单元，再有序合并，最终得到升序序列",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 45,
        "tags": ["排序", "分治", "递归"],
        "steps": [
            {"step": 1, "text": "将数组从中间分为左右两部分"},
            {"step": 2, "text": "递归地对左右两部分分别进行归并排序"},
            {"step": 3, "text": "用两个指针分别指向左右部分开头，准备合并"},
            {"step": 4, "text": "比较两指针所指元素，将较小者放入结果并移动指针"},
            {"step": 5, "text": "将剩余元素依次放入，完成本次合并"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "heap-sort",
        "title": "堆排序",
        "category": "algorithm",
        "subcategory": "sorting",
        "viz": "heap",
        "description": "利用大顶堆性质，反复将堆顶最大元素交换到末尾并调整堆，得到升序序列",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 45,
        "tags": ["排序", "堆", "树结构"],
        "steps": [
            {"step": 1, "text": "将无序数组构建为一个大顶堆"},
            {"step": 2, "text": "把堆顶元素（最大值）与末尾元素交换"},
            {"step": 3, "text": "堆大小减一，对新的堆顶执行下沉调整"},
            {"step": 4, "text": "重复交换与调整，直到堆中只剩一个元素"}
        ],
        "data": [64, 34, 25, 12, 22, 11, 90]
    },
    {
        "id": "linear-search",
        "title": "线性搜索",
        "category": "algorithm",
        "subcategory": "searching",
        "description": "从数组开头逐个检查元素，直到找到目标或遍历完毕",
        "difficulty": "easy",
        "grade_level": "初中",
        "duration": 20,
        "tags": ["搜索", "基础算法", "数组"],
        "steps": [
            {"step": 1, "text": "从数组第一个元素开始检查"},
            {"step": 2, "text": "比较当前元素是否等于目标值"},
            {"step": 3, "text": "如果相等，返回找到的位置"},
            {"step": 4, "text": "如果不等，继续检查下一个元素"},
            {"step": 5, "text": "如果遍历完数组还没找到，返回未找到"}
        ],
        "data": [12, 25, 34, 64, 90, 11, 22],
        "target": 11
    },
    {
        "id": "binary-search",
        "title": "二分搜索",
        "category": "algorithm",
        "subcategory": "searching",
        "description": "在有序数组中通过不断将搜索范围减半来查找目标",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 30,
        "tags": ["搜索", "高效算法", "分治"],
        "steps": [
            {"step": 1, "text": "确保数组已排序"},
            {"step": 2, "text": "找到中间位置，比较中间元素与目标"},
            {"step": 3, "text": "如果中间元素等于目标，返回找到"},
            {"step": 4, "text": "如果目标小于中间元素，在左半部分继续搜索"},
            {"step": 5, "text": "如果目标大于中间元素，在右半部分继续搜索"},
            {"step": 6, "text": "重复直到找到目标或搜索范围为空"}
        ],
        "data": [11, 12, 22, 25, 34, 64, 90],
        "target": 25
    },
    {
        "id": "neural-network",
        "title": "神经网络结构",
        "category": "concept",
        "subcategory": "ai",
        "description": "模拟人脑神经元连接的计算模型，由输入层、隐藏层和输出层组成",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 45,
        "tags": ["神经网络", "深度学习", "AI基础"],
        "steps": [
            {"step": 1, "text": "输入层接收原始数据（如图像像素、文字特征）"},
            {"step": 2, "text": "数据通过权重连接传递到隐藏层"},
            {"step": 3, "text": "隐藏层对数据进行非线性变换和特征提取"},
            {"step": 4, "text": "经过多层处理后，输出层产生最终预测结果"},
            {"step": 5, "text": "通过反向传播调整权重，让预测更准确"}
        ],
        "structure": {
            "input_nodes": 4,
            "hidden_layers": [3, 2],
            "output_nodes": 2
        }
    },
    {
        "id": "ml-training",
        "title": "机器学习训练过程",
        "category": "concept",
        "subcategory": "ai",
        "description": "数据经过模型处理，通过反馈不断优化模型参数的循环过程",
        "difficulty": "medium",
        "grade_level": "高中",
        "duration": 40,
        "tags": ["机器学习", "训练", "AI基础"],
        "steps": [
            {"step": 1, "text": "准备带标签的训练数据"},
            {"step": 2, "text": "数据输入到机器学习模型"},
            {"step": 3, "text": "模型根据当前参数做出预测"},
            {"step": 4, "text": "计算预测结果与真实标签的误差"},
            {"step": 5, "text": "根据误差调整模型参数"},
            {"step": 6, "text": "重复训练直到误差足够小"}
        ]
    },
    {
        "id": "data-flow",
        "title": "数据流向",
        "category": "concept",
        "subcategory": "fundamental",
        "description": "数据从输入到处理再到输出的完整流程",
        "difficulty": "easy",
        "grade_level": "初中",
        "duration": 25,
        "tags": ["数据流", "编程基础", "算法"],
        "steps": [
            {"step": 1, "text": "数据通过输入设备进入系统"},
            {"step": 2, "text": "数据经过预处理和清洗"},
            {"step": 3, "text": "核心算法对数据进行计算和转换"},
            {"step": 4, "text": "处理结果存储到数据库或缓存"},
            {"step": 5, "text": "最终输出呈现给用户"}
        ]
    },
    {
        "id": "cnn",
        "title": "卷积神经网络",
        "category": "concept",
        "subcategory": "ai",
        "description": "用卷积核提取图像局部特征，经池化降维，是图像识别的核心深度模型",
        "difficulty": "hard",
        "grade_level": "高中",
        "duration": 50,
        "tags": ["深度学习", "计算机视觉", "卷积"],
        "steps": [
            {"step": 1, "text": "卷积层用小窗口在图像上滑动，提取边缘、纹理等局部特征"},
            {"step": 2, "text": "激活层（如 ReLU）引入非线性，增强表达能力"},
            {"step": 3, "text": "池化层对特征图降采样，保留主要信息、减少参数量"},
            {"step": 4, "text": "多层堆叠后由全连接层映射到具体类别概率"},
            {"step": 5, "text": "浅层学边缘、深层学语义部件，形成层次化特征"}
        ],
        "structure": {"input_nodes": 4, "hidden_layers": [5, 4, 3], "output_nodes": 2}
    },
    {
        "id": "rnn",
        "title": "循环神经网络",
        "category": "concept",
        "subcategory": "ai",
        "description": "隐藏层引入循环连接，使模型具备对序列数据的记忆能力，适合语言与语音任务",
        "difficulty": "hard",
        "grade_level": "高中",
        "duration": 50,
        "tags": ["深度学习", "序列建模", "记忆"],
        "steps": [
            {"step": 1, "text": "每个时间步读取一个输入（如一个词）"},
            {"step": 2, "text": "结合上一时刻的隐藏状态与本时刻输入计算新状态"},
            {"step": 3, "text": "隐藏状态不断传递，形成对前面信息的'记忆'"},
            {"step": 4, "text": "最后根据全部记忆输出结果（如翻译、分类）"},
            {"step": 5, "text": "长程依赖可用 LSTM/GRU 门控结构缓解遗忘"}
        ],
        "structure": {"input_nodes": 3, "hidden_layers": [4, 4], "output_nodes": 2}
    },
    {
        "id": "decision-tree",
        "title": "决策树",
        "category": "concept",
        "subcategory": "data_structure",
        "description": "通过一系列判断问题对数据进行层层划分，形成可解释的树形分类/回归模型",
        "difficulty": "medium",
        "grade_level": "初中",
        "duration": 40,
        "tags": ["机器学习", "可解释", "分类"],
        "steps": [
            {"step": 1, "text": "从全部样本出发，选择一个最优特征进行划分"},
            {"step": 2, "text": "按特征值分成若干分支，进入子节点"},
            {"step": 3, "text": "对每个子节点递归分裂，直到纯度足够高或达到深度限制"},
            {"step": 4, "text": "叶子节点给出最终类别或数值结论"},
            {"step": 5, "text": "用剪枝防止过拟合，保证模型泛化能力"}
        ],
        "structure": {"input_nodes": 4, "hidden_layers": [3, 2], "output_nodes": 2}
    },
    {
        "id": "kmeans",
        "title": "K-Means 聚类",
        "category": "concept",
        "subcategory": "data_structure",
        "description": "通过迭代更新质心，将样本划分为 K 个紧凑簇的无监督聚类算法",
        "difficulty": "medium",
        "grade_level": "初中",
        "duration": 40,
        "tags": ["无监督", "聚类", "质心"],
        "steps": [
            {"step": 1, "text": "随机选择 K 个初始质心"},
            {"step": 2, "text": "把每个样本分配到距离最近的质心所在簇"},
            {"step": 3, "text": "重新计算每个簇的均值，更新质心位置"},
            {"step": 4, "text": "重复分配与更新，直到质心稳定"},
            {"step": 5, "text": "用肘部法或轮廓系数评估聚类效果并选择 K"}
        ],
        "structure": {"input_nodes": 4, "hidden_layers": [3], "output_nodes": 3}
    }
]

EXPLANATIONS = {
    "bubble-sort": {
        "primary_low": {
            "title": "冒泡排序入门",
            "content": "想象一下，我们有一排高矮不一的小朋友。冒泡排序就像让高个子小朋友一个个'冒泡'到队伍后面。\n\n具体做法是：从第一个小朋友开始，两两比较，如果左边的比右边的高，就让他们交换位置。这样一轮下来，最高的小朋友就跑到最后了。然后我们再从头开始，把第二高的小朋友送到倒数第二位。\n\n虽然这种方法有点笨，但它很容易理解，就像水中的气泡一样，大的气泡会慢慢浮到水面上。",
            "key_points": ["相邻比较", "交换位置", "每轮冒出最大元素"]
        },
        "primary_high": {
            "title": "冒泡排序详解",
            "content": "冒泡排序是一种简单的排序算法，它重复遍历要排序的数组，一次比较两个元素，如果它们的顺序错误就把它们交换过来。\n\n**工作原理：**\n1. 比较相邻元素。如果第一个比第二个大，就交换它们\n2. 对每一对相邻元素做同样的工作，从开始第一对到结尾的最后一对\n3. 这步做完后，最后的元素会是最大的数\n4. 针对所有元素重复以上步骤，除了最后一个\n5. 持续每次对越来越少的元素重复上面的步骤，直到没有任何一对数字需要比较\n\n**时间复杂度：** O(n²)",
            "key_points": ["相邻比较交换", "n-1轮遍历", "时间复杂度O(n²)"]
        },
        "middle_school": {
            "title": "冒泡排序原理",
            "content": "冒泡排序（Bubble Sort）是一种基础的交换排序算法。其核心思想是通过相邻元素的比较与交换，使较大的元素逐渐'浮'到数组的末端。\n\n**算法步骤：**\n1. 外层循环控制排序轮数，共需n-1轮\n2. 内层循环进行相邻元素比较，每轮比较次数递减\n3. 设置标志位优化：如果某轮没有发生交换，说明数组已有序\n\n**优化版本：**\n```python\ndef bubble_sort(arr):\n    n = len(arr)\n    for i in range(n-1):\n        swapped = False\n        for j in range(n-1-i):\n            if arr[j] > arr[j+1]:\n                arr[j], arr[j+1] = arr[j+1], arr[j]\n                swapped = True\n        if not swapped:\n            break\n    return arr\n```\n\n**特点：** 稳定排序，原地排序，适合小规模数据。",
            "key_points": ["交换排序", "相邻比较", "标志位优化"]
        },
        "high_school": {
            "title": "冒泡排序深度分析",
            "content": "冒泡排序是一种基于交换的排序算法，其名称源于较小元素会像气泡一样逐渐'浮'到数组顶端。\n\n**算法分析：**\n- **时间复杂度**：平均O(n²)，最好O(n)（有序数组+标志位优化），最坏O(n²)\n- **空间复杂度**：O(1)，原地排序\n- **稳定性**：稳定（相等元素相对顺序不变）\n\n**优化策略：**\n1. **标志位优化**：检测是否发生交换，提前终止\n2. **记录最后交换位置**：缩小下一轮比较范围\n3. **双向冒泡**：从左到右冒泡最大元素，从右到左冒泡最小元素\n\n**适用场景：**\n- 数据基本有序时效率较高\n- 教学演示算法思想\n- 小规模数据排序",
            "key_points": ["O(n²)时间复杂度", "原地排序", "稳定排序", "标志位优化"]
        }
    },
    "selection-sort": {
        "primary_low": {
            "title": "选择排序入门",
            "content": "选择排序就像在一堆苹果里挑最小的。每次我们都从剩下的苹果中找出最小的那个，放到已经排好的队伍里。\n\n比如说，我们有一排打乱的数字：[64, 34, 25, 12, 22, 11, 90]\n\n第一轮：找到最小的11，和第一个位置交换\n第二轮：从剩下的里面找到最小的12，和第二个位置交换\n第三轮：找到22，和第三个位置交换\n\n这样一步步选下去，就能把所有数字排好序了。",
            "key_points": ["找出最小元素", "交换位置", "逐步构建有序序列"]
        },
        "middle_school": {
            "title": "选择排序原理",
            "content": "选择排序（Selection Sort）是一种简单直观的排序算法。每次从未排序部分选出最小（或最大）元素，放到已排序部分的末尾。\n\n**算法步骤：**\n1. 假设第一个元素是最小的\n2. 遍历未排序部分，找到真正最小的元素\n3. 将最小元素与未排序部分的第一个元素交换\n4. 已排序部分扩大一个位置\n5. 重复直到所有元素排序完成\n\n**代码实现：**\n```python\ndef selection_sort(arr):\n    n = len(arr)\n    for i in range(n):\n        min_idx = i\n        for j in range(i+1, n):\n            if arr[j] < arr[min_idx]:\n                min_idx = j\n        arr[i], arr[min_idx] = arr[min_idx], arr[i]\n    return arr\n```\n\n**特点：** 不稳定排序，交换次数少。",
            "key_points": ["选择最小元素", "交换次数少", "不稳定排序"]
        },
        "high_school": {
            "title": "选择排序深度分析",
            "content": "选择排序是一种简单的排序算法，其核心思想是每次从未排序序列中选择最小元素放到已排序序列末尾。\n\n**算法分析：**\n- **时间复杂度**：O(n²)，无论最好最坏都是O(n²)\n- **空间复杂度**：O(1)，原地排序\n- **稳定性**：不稳定（交换可能改变相等元素相对顺序）\n\n**与冒泡排序对比：**\n| 特性 | 冒泡排序 | 选择排序 |\n|------|----------|----------|\n| 比较次数 | O(n²) | O(n²) |\n| 交换次数 | O(n²) | O(n) |\n| 稳定性 | 稳定 | 不稳定 |\n| 适应性 | 对有序数据有优化 | 无优化 |\n\n**适用场景：**\n- 交换成本较高的场景\n- 内存受限的嵌入式系统",
            "key_points": ["O(n²)比较", "O(n)交换", "不稳定排序"]
        }
    },
    "insertion-sort": {
        "middle_school": {
            "title": "插入排序原理",
            "content": "插入排序（Insertion Sort）就像整理扑克牌，每次拿到一张新牌，就把它插入到已整理好的牌中的正确位置。\n\n**算法步骤：**\n1. 将第一个元素视为已排序\n2. 取出下一个元素，在已排序部分从后向前扫描\n3. 如果已排序元素大于当前元素，则向后移动\n4. 找到合适位置，插入当前元素\n5. 重复直到所有元素插入完毕\n\n**代码实现：**\n```python\ndef insertion_sort(arr):\n    for i in range(1, len(arr)):\n        key = arr[i]\n        j = i - 1\n        while j >= 0 and arr[j] > key:\n            arr[j+1] = arr[j]\n            j -= 1\n        arr[j+1] = key\n    return arr\n```\n\n**特点：** 稳定排序，对小规模或基本有序数据效率高。",
            "key_points": ["逐个插入", "向前扫描", "稳定排序"]
        }
    },
    "quick-sort": {
        "high_school": {
            "title": "快速排序深度分析",
            "content": "快速排序（Quick Sort）是一种高效的分治排序算法，由Tony Hoare于1960年提出。\n\n**核心思想：**\n1. **划分**：选择基准元素，将数组分为两部分，左边小于基准，右边大于基准\n2. **递归**：对左右两部分分别递归排序\n3. **合并**：子数组已有序，无需合并\n\n**算法步骤：**\n```python\ndef quick_sort(arr, low, high):\n    if low < high:\n        pi = partition(arr, low, high)\n        quick_sort(arr, low, pi - 1)\n        quick_sort(arr, pi + 1, high)\n\ndef partition(arr, low, high):\n    pivot = arr[high]\n    i = low - 1\n    for j in range(low, high):\n        if arr[j] <= pivot:\n            i += 1\n            arr[i], arr[j] = arr[j], arr[i]\n    arr[i+1], arr[high] = arr[high], arr[i+1]\n    return i + 1\n```\n\n**算法分析：**\n- **时间复杂度**：平均O(n log n)，最坏O(n²)，最好O(n log n)\n- **空间复杂度**：O(log n)（递归栈）\n- **稳定性**：不稳定\n\n**优化策略：**\n- 随机选择基准\n- 三数取中选择基准\n- 小规模数据切换插入排序",
            "key_points": ["分治策略", "O(n log n)平均时间", "基准选择"]
        }
    },
    "linear-search": {
        "primary_low": {
            "title": "线性搜索入门",
            "content": "线性搜索就像在书架上找一本书，从第一本开始一本一本地看，直到找到想要的书。\n\n比如说，我们要在数字[12, 25, 34, 64, 90, 11, 22]中找到数字11：\n\n1. 检查12，不是11\n2. 检查25，不是11\n3. 检查34，不是11\n4. 检查64，不是11\n5. 检查90，不是11\n6. 检查11，找到了！\n\n虽然这种方法有点慢，但它很简单，而且不需要提前把数字排好序。",
            "key_points": ["逐个检查", "无需排序", "简单直观"]
        },
        "middle_school": {
            "title": "线性搜索原理",
            "content": "线性搜索（Linear Search），也叫顺序搜索，是一种最简单的搜索算法。\n\n**算法步骤：**\n1. 从数组第一个元素开始\n2. 比较当前元素与目标值\n3. 如果相等，返回索引位置\n4. 如果不等，继续检查下一个元素\n5. 如果遍历完数组仍未找到，返回-1\n\n**代码实现：**\n```python\ndef linear_search(arr, target):\n    for i in range(len(arr)):\n        if arr[i] == target:\n            return i\n    return -1\n```\n\n**时间复杂度：** O(n)\n\n**适用场景：** 无序数组、小规模数据、数据不经常搜索。",
            "key_points": ["顺序检查", "O(n)时间", "无序数组"]
        }
    },
    "binary-search": {
        "middle_school": {
            "title": "二分搜索原理",
            "content": "二分搜索（Binary Search）就像查字典。字典是按字母排序的，我们不用从头开始翻，而是直接翻到中间，判断要找的字在左边还是右边。\n\n**前提条件：** 数组必须是有序的！\n\n**算法步骤：**\n1. 设置左右指针\n2. 计算中间位置\n3. 如果中间元素等于目标，返回找到\n4. 如果目标小于中间元素，在左半部分搜索\n5. 如果目标大于中间元素，在右半部分搜索\n6. 重复直到找到或搜索范围为空\n\n**代码实现：**\n```python\ndef binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n```\n\n**时间复杂度：** O(log n)",
            "key_points": ["有序数组", "二分查找", "O(log n)时间"]
        },
        "high_school": {
            "title": "二分搜索深度分析",
            "content": "二分搜索（Binary Search）是一种高效的搜索算法，利用分治策略在有序数组中查找目标。\n\n**算法分析：**\n- **时间复杂度**：O(log n)\n- **空间复杂度**：O(1)（迭代）或 O(log n)（递归）\n- **前提条件**：数组必须有序\n\n**常见变体：**\n1. **查找第一个等于目标的元素**\n2. **查找最后一个等于目标的元素**\n3. **查找第一个大于等于目标的元素**\n4. **查找最后一个小于等于目标的元素**\n\n**边界处理：**\n- 使用 `left <= right` 作为循环条件\n- 计算中点时防止溢出：`mid = left + (right - left) // 2`\n\n**适用场景：**\n- 有序数组的频繁搜索\n- 静态数据集\n- 需要O(log n)时间复杂度的场景",
            "key_points": ["分治策略", "O(log n)时间", "边界处理"]
        }
    },
    "neural-network": {
        "middle_school": {
            "title": "神经网络入门",
            "content": "神经网络是一种模拟人脑工作方式的计算模型。就像我们大脑中有很多神经元互相连接一样，神经网络也有很多'人工神经元'。\n\n**神经网络的组成：**\n1. **输入层**：接收外部数据，比如一张图片的像素值\n2. **隐藏层**：对数据进行处理和转换，提取特征\n3. **输出层**：产生最终结果，比如判断图片里是什么物体\n\n**工作原理：**\n1. 数据从输入层进入\n2. 通过连接传递到隐藏层，每个连接都有权重\n3. 隐藏层对数据进行计算\n4. 结果传递到输出层\n5. 通过训练不断调整权重，让预测更准确\n\n你可以把神经网络想象成一个复杂的黑盒子，输入数据进去，就能得到想要的答案。",
            "key_points": ["输入层", "隐藏层", "输出层", "权重"]
        },
        "high_school": {
            "title": "神经网络结构详解",
            "content": "神经网络（Neural Network）是深度学习的基础模型，由大量人工神经元相互连接组成。\n\n**神经元模型：**\n```\n输入 x1, x2, x3\n    ↓ (权重 w1, w2, w3)\n加权求和: z = w1*x1 + w2*x2 + w3*x3 + b\n    ↓ (激活函数 σ)\n输出: a = σ(z)\n```\n\n**网络结构：**\n- **输入层**：原始数据输入，节点数等于特征维度\n- **隐藏层**：特征提取和转换，层数和节点数可自由设计\n- **输出层**：最终预测结果，节点数等于分类类别数\n\n**前向传播：**\n数据从输入层逐层向前传递，每一层的输出是下一层的输入。\n\n**反向传播：**\n根据预测误差，从输出层反向计算梯度，更新各层权重。\n\n**常见激活函数：**\n- Sigmoid：将输出压缩到(0,1)\n- ReLU：max(0, x)\n- Tanh：将输出压缩到(-1,1)\n\n**训练过程：**\n1. 前向传播计算预测\n2. 计算损失函数\n3. 反向传播计算梯度\n4. 梯度下降更新权重\n5. 重复直到收敛",
            "key_points": ["前向传播", "反向传播", "激活函数", "梯度下降"]
        }
    },
    "ml-training": {
        "middle_school": {
            "title": "机器学习训练过程",
            "content": "机器学习训练就像教小朋友学认字。我们给小朋友看很多图片，告诉他们图片里是什么，小朋友会慢慢记住这些特征，以后就能自己认出新的图片了。\n\n**训练流程：**\n1. **准备数据**：收集大量带标签的图片\n2. **输入模型**：把图片给机器学习模型看\n3. **模型预测**：模型尝试判断图片里是什么\n4. **计算误差**：看看模型判断得对不对\n5. **调整参数**：根据错误调整模型的'记忆'\n6. **重复训练**：不断重复，直到模型判断得越来越准\n\n就像小朋友需要反复练习一样，机器学习模型也需要训练很多次才能学好。",
            "key_points": ["训练数据", "模型预测", "误差计算", "参数调整"]
        },
        "high_school": {
            "title": "机器学习训练详解",
            "content": "机器学习训练是一个迭代优化过程，通过不断调整模型参数来最小化预测误差。\n\n**训练流程：**\n\n1. **数据准备**\n   - 训练集：用于调整模型参数\n   - 验证集：用于调整超参数\n   - 测试集：用于评估最终模型\n\n2. **前向传播**\n   - 输入数据经过模型计算\n   - 得到预测值 ŷ\n\n3. **损失计算**\n   - 计算预测值与真实值的差异\n   - 常用损失函数：MSE、交叉熵\n\n4. **反向传播**\n   - 使用链式法则计算梯度\n   - ∂L/∂w：损失函数对权重的梯度\n\n5. **参数更新**\n   - 使用优化器更新权重\n   - w = w - α * ∂L/∂w\n   - 常见优化器：SGD、Adam、RMSprop\n\n6. **迭代训练**\n   - 一个epoch：遍历整个训练集一次\n   - 训练直到损失收敛\n\n**过拟合与欠拟合：**\n- 过拟合：模型在训练集表现好，测试集表现差\n- 欠拟合：模型在训练集和测试集都表现差\n- 解决方法：正则化、数据增强、早停",
            "key_points": ["训练集/验证集/测试集", "损失函数", "优化器", "过拟合"]
        }
    },
    "data-flow": {
        "primary_low": {
            "title": "数据流向",
            "content": "数据流向就像水从水龙头流到杯子里的过程：\n\n1. **输入**：水从水龙头流出来（数据从键盘、鼠标等输入设备进入）\n2. **处理**：水经过水管（数据经过程序处理和计算）\n3. **输出**：水流进杯子里（结果显示在屏幕上或保存到文件）\n\n比如说，当你在计算器上输入1+2并按下等于键：\n1. 输入：你输入了数字1、加号和数字2\n2. 处理：计算器计算1+2=3\n3. 输出：屏幕显示结果3\n\n这就是一个简单的数据流向过程！",
            "key_points": ["输入", "处理", "输出"]
        },
        "middle_school": {
            "title": "数据流向原理",
            "content": "数据流向（Data Flow）描述了数据在系统中从输入到输出的完整路径。\n\n**典型数据流：**\n\n1. **数据采集**\n   - 传感器、用户输入、文件读取\n   - 数据格式：文本、图像、音频、数值\n\n2. **数据预处理**\n   - 数据清洗：去除噪声和异常值\n   - 数据转换：归一化、标准化、编码\n   - 数据分割：训练集、验证集、测试集\n\n3. **数据处理**\n   - 算法计算和转换\n   - 数据结构操作\n   - 业务逻辑处理\n\n4. **数据存储**\n   - 数据库存储\n   - 缓存存储\n   - 文件存储\n\n5. **数据输出**\n   - 用户界面展示\n   - API响应\n   - 文件导出\n\n**数据流图（DFD）：**\n使用图形化方式表示数据流向，包括：\n- 外部实体：数据源或数据目的地\n- 过程：数据处理步骤\n- 数据流：数据流动方向\n- 数据存储：数据存储位置",
            "key_points": ["数据采集", "预处理", "处理", "存储", "输出"]
        }
    },
    "merge-sort": {
        "middle_school": {
            "title": "归并排序原理",
            "content": "归并排序（Merge Sort）用'分而治之'的思路：先把数组不断从中间分成两半，一直分到每半只剩一个数字（一个数字天然有序），再把两个有序的小段'合并'成一个更大的有序段，最后合成完整的有序数组。\n\n**合并过程：**\n1. 准备一个临时空间\n2. 用两个指针分别指向左右两段的开头\n3. 比较指针所指数字，把较小的放进结果，并移动该指针\n4. 重复直到某一段用完，再把另一段剩余数字依次放入\n\n**特点：** 稳定排序，时间复杂度始终为 O(n log n)，适合大规模数据。",
            "key_points": ["分治思想", "有序合并", "O(n log n)"]
        },
        "high_school": {
            "title": "归并排序深度分析",
            "content": "归并排序（Merge Sort）是一种典型的分治算法。\n\n**核心步骤：**\n1. **分解**：将区间 [lo, hi] 从中点分为 [lo, mid] 与 [mid+1, hi]\n2. **解决**：递归排序左右子区间\n3. **合并**：用双指针将两段有序数组合并到临时数组，再拷回原数组\n\n**算法分析：**\n- **时间复杂度**：O(n log n)（最好/最坏/平均均相同）\n- **空间复杂度**：O(n)（临时数组）\n- **稳定性**：稳定\n\n**代码实现：**\n```python\ndef merge_sort(arr, lo, hi):\n    if lo >= hi:\n        return\n    mid = (lo + hi) // 2\n    merge_sort(arr, lo, mid)\n    merge_sort(arr, mid + 1, hi)\n    merge(arr, lo, mid, hi)\n```\n\n**适用场景：** 外部排序、链表排序、需要稳定排序的大规模数据。",
            "key_points": ["分治", "双指针合并", "O(n log n)", "稳定", "O(n)空间"]
        }
    },
    "heap-sort": {
        "middle_school": {
            "title": "堆排序原理",
            "content": "堆排序（Heap Sort）借助一种叫'堆'的特殊二叉树：大顶堆中每个节点都不小于它的两个子节点，所以堆顶一定最大。\n\n**步骤：**\n1. 先把整个数组调整成大顶堆\n2. 把堆顶（最大数）换到数组末尾，最大的数就归位了\n3. 堆变小一点，重新把新的堆顶'下沉'调整回大顶堆\n4. 重复交换与调整，直到全部排好\n\n**特点：** 不需要额外大空间，但不稳定。",
            "key_points": ["大顶堆", "堆顶最大", "下沉调整"]
        },
        "high_school": {
            "title": "堆排序深度分析",
            "content": "堆排序（Heap Sort）利用堆（完全二叉树）结构进行排序。\n\n**核心步骤：**\n1. **建堆**：从最后一个非叶子节点自底向上执行下沉（heapify），将数组调整为大顶堆\n2. **排序**：交换堆顶与末尾元素，堆大小减一，对堆顶执行 heapify\n3. 重复直到堆中只剩一个元素\n\n**算法分析：**\n- **时间复杂度**：O(n log n)（建堆 O(n)，每次 heapify O(log n)，共 n 次）\n- **空间复杂度**：O(1)，原地排序\n- **稳定性**：不稳定\n\n**下沉（heapify）关键：**\n```python\ndef heapify(a, n, root):\n    largest = root\n    l, r = 2*root+1, 2*root+2\n    if l < n and a[l] > a[largest]: largest = l\n    if r < n and a[r] > a[largest]: largest = r\n    if largest != root:\n        a[root], a[largest] = a[largest], a[root]\n        heapify(a, n, largest)\n```\n\n**适用场景：** 需要原地、O(n log n) 且空间受限的场景。",
            "key_points": ["大顶堆", "heapify下沉", "O(n log n)", "原地排序", "不稳定"]
        }
    },
    "cnn": {
        "middle_school": {
            "title": "卷积神经网络入门",
            "content": "卷积神经网络（CNN）是专门用来'看'图片的神经网络。普通神经网络把整张图摊平处理，会丢掉位置信息；CNN 用一个个小窗口（卷积核）在图片上滑动，专门捕捉局部特征，比如边缘、角点。\n\n**流程：**\n1. 卷积层：小窗口扫描图像，提取特征\n2. 池化层：把特征图缩小，保留重要信息\n3. 多层堆叠后，用全连接层判断图片里是什么\n\n就像先用放大镜看局部细节，再综合判断整体。CNN 让电脑在识图、人脸识别上表现很好。",
            "key_points": ["卷积核", "局部特征", "池化降维"]
        },
        "high_school": {
            "title": "卷积神经网络结构详解",
            "content": "卷积神经网络（CNN）是处理网格状数据（图像）的主流深度模型。\n\n**核心组件：**\n1. **卷积层**：用可学习的卷积核在输入上滑动做互相关运算，输出特征图，具备局部连接与权值共享特性\n2. **激活层**：通常接 ReLU 引入非线性\n3. **池化层**：最大/平均池化降采样，提升平移不变性、减少参数量\n4. **全连接层**：将高层特征映射到类别概率\n\n**关键性质：**\n- 权值共享：同一卷积核在整图复用，大幅减少参数\n- 局部感受野：每层只关注局部区域\n- 层次化特征：浅层学边缘/纹理，深层学语义部件\n\n**典型结构：** 输入 → [Conv+ReLU+Pool]×N → Flatten → FC → Softmax。",
            "key_points": ["卷积核/权值共享", "池化", "层次化特征", "感受野"]
        }
    },
    "rnn": {
        "middle_school": {
            "title": "循环神经网络入门",
            "content": "循环神经网络（RNN）擅长处理'有先后'的数据，比如一句话、一段语音。普通网络看完一个词就忘了，RNN 会有一个'记忆'把前面看到的信息带到下一步。\n\n**通俗理解：**\n1. 每读一个词，就结合之前的记忆一起理解\n2. 记忆会不断更新，越往后越了解整句话\n3. 最后根据全部记忆给出答案\n\n所以 RNN 能处理句子、翻译、语音等序列任务，是理解'顺序'的好帮手。",
            "key_points": ["记忆传递", "处理序列", "逐步理解"]
        },
        "high_school": {
            "title": "循环神经网络结构详解",
            "content": "循环神经网络（RNN）在隐藏层引入循环连接，使网络具备对序列的'记忆'能力。\n\n**核心公式（单步）：**\n```\nh_t = tanh(W_xh · x_t + W_hh · h_{t-1} + b)\n```\n其中 h_t 为当前时刻隐藏状态，h_{t-1} 为上一时刻状态，x_t 为当前输入。\n\n**特点与局限：**\n- 能建模时间依赖，适合语言模型、机器翻译\n- 长程依赖易梯度消失/爆炸\n\n**改进变体：**\n- **LSTM**：引入遗忘门、输入门、输出门，缓解长程遗忘\n- **GRU**：门控循环单元，结构更简洁\n\n**序列到序列（Seq2Seq）**：编码器 RNN 压缩上下文，解码器 RNN 生成输出，构成翻译等任务基础。",
            "key_points": ["隐藏状态循环", "梯度消失", "LSTM/GRU", "Seq2Seq"]
        }
    },
    "decision-tree": {
        "middle_school": {
            "title": "决策树入门",
            "content": "决策树就像玩'二十个问题'游戏：通过一连串的是/否问题，一步步把东西分门别类。\n\n**例子（判断是不是苹果）：**\n1. 是圆的吗？→ 是\n2. 是红色的吗？→ 是\n3. 能吃吗？→ 是\n→ 很可能是苹果！\n\n每回答一个问题，就走到下一个分支，直到叶子节点给出结论。决策树好处是看得见、好理解，不像有些模型是'黑盒子'。",
            "key_points": ["层层提问", "分支判断", "可解释"]
        },
        "high_school": {
            "title": "决策树结构详解",
            "content": "决策树（Decision Tree）是一种树形监督学习模型，可用于分类与回归。\n\n**构建思路（ID3 / C4.5 / CART）：**\n1. 选择最优特征和切分点，使子节点的'纯度'最高\n2. 纯度度量：信息增益（ID3）、信息增益比（C4.5）、基尼系数（CART）\n3. 递归分裂，直到纯度达标或达到最大深度\n\n**关键概念：**\n- **信息熵**：H = -Σ p_i log p_i，衡量混乱程度\n- **信息增益**：分裂前后熵的下降量\n- **过拟合**：树过深会记住噪声，需用剪枝（预剪枝/后剪枝）控制\n\n**优缺点：**\n- 优点：可解释性强、无需归一化、支持类别/数值特征\n- 缺点：不稳定、易过拟合，常作为随机森林等集成模型的基学习器。",
            "key_points": ["信息增益/基尼", "递归分裂", "剪枝", "可解释"]
        }
    },
    "kmeans": {
        "middle_school": {
            "title": "K-Means 聚类入门",
            "content": "K-Means 是一种'把相似的东西归到一起'的方法（聚类）。比如把班里同学按兴趣分成几个小组。\n\n**做法：**\n1. 先随便选 K 个'小组长'（中心点）\n2. 每个同学加入离自己最近的小组长\n3. 重新计算每个小组的中心位置\n4. 再按新中心重新分组，反复直到大家不再换组\n\n最终得到 K 个相对紧凑的群体，常用于客户分群、图片压缩等。",
            "key_points": ["选中心点", "就近分组", "迭代更新"]
        },
        "high_school": {
            "title": "K-Means 聚类详解",
            "content": "K-Means 是最经典的基于质心的划分式聚类算法，目标是最小化簇内平方误差和（SSE）。\n\n**迭代步骤：**\n1. **初始化**：随机选择 K 个质心\n2. **分配**：将每个样本划入最近的质心（欧氏距离）\n3. **更新**：重新计算每个簇的均值作为新质心\n4. 重复 2–3 直到质心稳定或达到最大迭代次数\n\n**目标函数：** J = Σ_k Σ_{x∈C_k} ||x - μ_k||²\n\n**优缺点：**\n- 优点：简单、快、易实现\n- 缺点：需预先指定 K、对初值敏感、只适合凸形簇\n\n**改进：** K-Means++ 优化初始化；肘部法（Elbow）选择 K；可用轮廓系数评估聚类质量。",
            "key_points": ["质心迭代", "SSE目标", "K-Means++", "肘部法"]
        }
    }
}


class AnimationService:
    def __init__(self):
        self.animations = ANIMATIONS
        self.explanations = EXPLANATIONS

    def get_all_animations(self) -> List[Dict[str, Any]]:
        return self.animations

    def get_animation_by_id(self, animation_id: str) -> Dict[str, Any]:
        animation = next((a for a in self.animations if a["id"] == animation_id), None)
        if not animation:
            raise HTTPException(status_code=404, detail="动画不存在")
        return animation

    def get_animations_by_category(self, category: str) -> List[Dict[str, Any]]:
        return [a for a in self.animations if a["category"] == category]

    async def generate_explanation(self, animation_id: str, grade_level: str = "middle_school") -> Dict[str, Any]:
        animation = self.get_animation_by_id(animation_id)
        # [⑦] 优先调用 MaaS 生成分学段讲解；失败时降级到预设讲解(真实教育内容)
        try:
            grade_label = {
                "primary_low": "小学低年级",
                "primary_high": "小学高年级",
                "middle_school": "初中",
                "high_school": "高中",
            }.get(grade_level, "初中")
            prompt = (
                f"请为{grade_label}学生讲解算法动画《{animation['title']}》。\n"
                f"算法描述：{animation.get('description', '')}\n"
                "请给出适合该学段的讲解内容（中文，Markdown）以及3-5个关键要点列表。"
            )
            resp = await yuanjing_client.chat_completion(
                messages=[{"role": "user", "content": prompt}],
                model=settings.MAAS_MODEL,
                temperature=0.6,
                max_tokens=settings.MAAS_MAX_TOKENS,
            )
            content = resp["choices"][0]["message"]["content"] or ""
            if content:
                return {
                    "success": True,
                    "animation_id": animation_id,
                    "title": animation["title"],
                    "content": content,
                    "key_points": _extract_key_points(content),
                    "grade_level": grade_level,
                    "animation_info": {
                        "title": animation["title"],
                        "description": animation["description"],
                        "category": animation["category"],
                        "difficulty": animation["difficulty"],
                    },
                }
        except Exception as e:
            print(f"AI animation explanation failed: {e}")
        # 降级到预设讲解(真实教育内容,非伪造)
        if animation_id not in self.explanations:
            return {
                "success": True,
                "animation_id": animation_id,
                "title": animation["title"],
                "content": f"暂无{grade_level}学段的讲解内容，请参考动画演示学习。",
                "key_points": [],
            }
        grade_key = grade_level.lower().replace(" ", "_")
        if grade_key not in self.explanations[animation_id]:
            grade_key = "middle_school"
        explanation = self.explanations[animation_id].get(grade_key)
        return {
            "success": True,
            "animation_id": animation_id,
            "title": explanation["title"],
            "content": explanation["content"],
            "key_points": explanation["key_points"],
            "grade_level": grade_level,
            "animation_info": {
                "title": animation["title"],
                "description": animation["description"],
                "category": animation["category"],
                "difficulty": animation["difficulty"],
            },
        }

    def get_animation_list(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": a["id"],
                "title": a["title"],
                "category": a["category"],
                "subcategory": a["subcategory"],
                "viz": a.get("viz", "bubble"),
                "description": a["description"],
                "difficulty": a["difficulty"],
                "grade_level": a["grade_level"],
                "tags": a["tags"]
            }
            for a in self.animations
        ]


animation_service = AnimationService()


def _extract_key_points(content: str) -> List[str]:
    # [⑦] 从 MaaS 返回的 Markdown 内容中提取要点列表
    points: List[str] = []
    for line in content.splitlines():
        s = line.strip()
        if s.startswith("- ") or s.startswith("* "):
            points.append(s[2:].strip())
        elif s.startswith("**") and s.endswith("**") and 1 < len(s) < 40:
            points.append(s[2:-2].strip())
    return points[:6]