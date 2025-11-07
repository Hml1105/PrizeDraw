// 题库数据
let questionBanks = {};

// 当前状态
let currentState = {
    bank: null, // 当前题库 ('frontend' 或 'backend')
    category: null, // 当前板块
    questions: [], // 当前题目列表（随机3题）
    currentQuestionIndex: 0, // 当前题目索引
    selectedOption: null, // 当前选择的选项索引
    correctAnswers: 0, // 答对的题目数
    gameCompleted: false // 游戏是否已完成（答错或全部答完）
};

// 加载题库数据
async function loadQuestionBanks() {
    try {
        const response = await fetch('questions.json');
        questionBanks = await response.json();
        console.log('题库数据加载成功');
    } catch (error) {
        console.error('加载题库数据失败:', error);
        // 如果加载失败，可以使用默认数据
        questionBanks = {
            frontend: { title: "前端开发", categories: {} },
            backend: { title: "后端开发", categories: {} }
        };
    }
}

// 从数组中随机选择指定数量的元素
function getRandomElements(array, count) {
    const shuffled = [...array].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

// 选择前端或后端
function selectCategory(bank) {
    currentState.bank = bank;
    currentState.category = null;
    currentState.questions = [];
    currentState.currentQuestionIndex = 0;
    currentState.selectedOption = null;
    currentState.correctAnswers = 0;
    currentState.gameCompleted = false;
    
    document.getElementById('selectionScreen').style.display = 'none';
    document.getElementById('categoryScreen').style.display = 'block';
    document.getElementById('categoryTitle').textContent = `选择${questionBanks[bank].title}知识板块`;
    
    // 生成板块网格
    const categoryGrid = document.getElementById('categoryGrid');
    categoryGrid.innerHTML = '';
    
    for (const key in questionBanks[bank].categories) {
        const category = questionBanks[bank].categories[key];
        const categoryCard = document.createElement('div');
        categoryCard.className = 'category-card';
        categoryCard.onclick = () => selectSubCategory(key);
        
        categoryCard.innerHTML = `
            <div class="category-icon">${category.icon}</div>
            <h3>${category.title}</h3>
            <p>随机抽取3题</p>
        `;
        
        categoryGrid.appendChild(categoryCard);
    }
}

// 选择具体板块
function selectSubCategory(categoryKey) {
    currentState.category = categoryKey;
    
    // 从该板块中随机选择3题
    const allQuestions = questionBanks[currentState.bank].categories[categoryKey].questions;
    currentState.questions = getRandomElements(allQuestions, 3);
    
    currentState.currentQuestionIndex = 0;
    currentState.selectedOption = null;
    currentState.correctAnswers = 0;
    currentState.gameCompleted = false;
    
    document.getElementById('categoryScreen').style.display = 'none';
    document.getElementById('quizScreen').style.display = 'block';
    document.getElementById('quizTitle').textContent = questionBanks[currentState.bank].categories[categoryKey].title;
    
    loadQuestion();
}

// 加载题目
function loadQuestion() {
    const question = currentState.questions[currentState.currentQuestionIndex];
    document.getElementById('questionText').textContent = question.question;
    
    // 更新进度条
    const progress = ((currentState.currentQuestionIndex + 1) / currentState.questions.length) * 100;
    document.getElementById('progressBar').style.width = `${progress}%`;
    
    // 生成选项
    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = '';
    
    question.options.forEach((option, index) => {
        const optionElement = document.createElement('div');
        optionElement.className = 'option';
        optionElement.textContent = `${String.fromCharCode(65 + index)}. ${option}`;
        optionElement.onclick = () => selectOption(index);
        
        optionsContainer.appendChild(optionElement);
    });
    
    // 重置提交按钮
    document.getElementById('submitBtn').disabled = true;
    currentState.selectedOption = null;
}

// 选择选项
function selectOption(index) {
    // 移除之前的选择
    const options = document.querySelectorAll('.option');
    options.forEach(option => option.classList.remove('selected'));
    
    // 设置当前选择
    options[index].classList.add('selected');
    currentState.selectedOption = index;
    document.getElementById('submitBtn').disabled = false;
}

// 提交答案
function submitAnswer() {
    if (currentState.selectedOption === null) return;
    
    const question = currentState.questions[currentState.currentQuestionIndex];
    const isCorrect = currentState.selectedOption === question.answer;
    
    // 显示结果弹窗
    const resultModal = document.getElementById('resultModal');
    const resultIcon = document.getElementById('resultIcon');
    const resultTitle = document.getElementById('resultTitle');
    const explanationText = document.getElementById('explanationText');
    const nextBtn = document.getElementById('nextBtn');
    
    if (isCorrect) {
        currentState.correctAnswers++;
        resultIcon.innerHTML = '🎉';
        resultIcon.className = 'result-icon correct';
        resultTitle.innerHTML = '恭喜你，答对了！';
        resultTitle.className = 'correct';
        explanationText.innerHTML = `<strong>解析：</strong> ${question.explanation}`;
        
        // 如果是最后一题
        if (currentState.currentQuestionIndex === currentState.questions.length - 1) {
            currentState.gameCompleted = true;
            
            // 根据答对题目数量给予奖励
            let rewardText = '';
            if (currentState.correctAnswers === 3) {
                rewardText = `<br><br><strong>太棒了！你全部答对了！</strong> 你获得了 <span class="highlight">3次抽奖机会</span>！`;
            } else if (currentState.correctAnswers === 2) {
                rewardText = `<br><br><strong>不错哦！你答对了2题！</strong> 你获得了 <span class="highlight">2次抽奖机会</span>！`;
            } else if (currentState.correctAnswers === 1) {
                rewardText = `<br><br><strong>继续加油！你答对了1题！</strong> 你获得了 <span class="highlight">1次抽奖机会</span>！`;
            }
            
            explanationText.innerHTML += rewardText;
            nextBtn.textContent = '去抽奖';
            nextBtn.onclick = function() {
                document.getElementById('resultModal').style.display = 'none';
                showLotteryScreen(currentState.correctAnswers);
            };
        } else {
            explanationText.innerHTML += `<br><br><strong>奖励：</strong> 继续下一题！`;
            nextBtn.textContent = '继续答题';
            nextBtn.onclick = nextQuestion;
        }
    } else {
        currentState.gameCompleted = true;
        resultIcon.innerHTML = '💡';
        resultIcon.className = 'result-icon incorrect';
        resultTitle.innerHTML = '答错了，再接再厉！';
        resultTitle.className = 'incorrect';
        
        // 根据已经答对的题目数量给予奖励
        let rewardText = '';
        if (currentState.correctAnswers === 0) {
            rewardText = `<br><br><strong>安慰奖：</strong> 获得一颗糖果！`;
        } else if (currentState.correctAnswers === 1) {
            rewardText = `<br><br><strong>你答对了1题！</strong> 你获得了 <span class="highlight">1次抽奖机会</span>！`;
        } else if (currentState.correctAnswers === 2) {
            rewardText = `<br><br><strong>你答对了2题！</strong> 你获得了 <span class="highlight">2次抽奖机会</span>！`;
        }
        
        explanationText.innerHTML = `<strong>解析：</strong> ${question.explanation}${rewardText}`;
        nextBtn.textContent = currentState.correctAnswers > 0 ? '去抽奖' : '返回板块';
        nextBtn.onclick = function() {
            document.getElementById('resultModal').style.display = 'none';
            if (currentState.correctAnswers > 0) {
                showLotteryScreen(currentState.correctAnswers);
            } else {
                goBackToCategory();
            }
        };
    }
    
    resultModal.style.display = 'flex';
}

// 下一题
function nextQuestion() {
    document.getElementById('resultModal').style.display = 'none';
    
    if (!currentState.gameCompleted) {
        currentState.currentQuestionIndex++;
        loadQuestion();
    }
}

// 返回选择板块
function goBackToCategory() {
    document.getElementById('resultModal').style.display = 'none';
    document.getElementById('quizScreen').style.display = 'none';
    document.getElementById('categoryScreen').style.display = 'block';
}

// 返回选择前端/后端
function goBackToSelection() {
    document.getElementById('categoryScreen').style.display = 'none';
    document.getElementById('selectionScreen').style.display = 'block';
}

// 初始化
window.onload = function() {
    loadQuestionBanks();
};

// 奖品配置
const prizes = [
    { name: "保温杯", icon: "🏆", quantity: 1, weight: 1 },
    { name: "棒棒糖", icon: "🍭", quantity: 130, weight: 30 },
    { name: "普通钥匙扣", icon: "🔑", quantity: 50, weight: 20 },
    { name: "定制钥匙扣", icon: "🔐", quantity: 50, weight: 20 },
    { name: "薯片", icon: "🥔", quantity: 50, weight: 20 },
    { name: "学习资料", icon: "📚", quantity: Infinity, weight: 10 }
];

// 抽奖状态
let lotteryState = {
    chances: 0,
    isSpinning: false,
    currentRotation: 0,
    wonPrizes: [] // 存储抽中的奖品
};

// 显示抽奖结果页面
function showLotteryResultScreen() {
    document.getElementById('lotteryScreen').style.display = 'none';
    document.getElementById('lotteryResultScreen').style.display = 'block';
    
    // 更新总奖品数量
    document.getElementById('totalPrizes').textContent = lotteryState.wonPrizes.length;
    
    // 生成奖品列表
    const resultContainer = document.getElementById('resultContainer');
    
    if (lotteryState.wonPrizes.length === 0) {
        resultContainer.innerHTML = `
            <div class="empty-result">
                <div class="icon">😢</div>
                <h3>很遗憾，这次没有抽中奖品</h3>
                <p>下次再接再厉！</p>
            </div>
        `;
    } else {
        resultContainer.innerHTML = '';
        lotteryState.wonPrizes.forEach((prize, index) => {
            const resultItem = document.createElement('div');
            resultItem.className = 'result-item';
            resultItem.innerHTML = `
                <div class="result-icon">${prize.icon}</div>
                <div class="result-details">
                    <h3>${prize.name}</h3>
                    <p>第${index + 1}次抽奖获得</p>
                </div>
            `;
            resultContainer.appendChild(resultItem);
        });
    }
}

// 抽奖函数 - 修复版本
function spinWheel() {
    if (lotteryState.isSpinning) return;
    if (lotteryState.chances <= 0) {
        alert('没有抽奖机会了！');
        return;
    }
    
    lotteryState.isSpinning = true;
    lotteryState.chances--;
    document.getElementById('lotteryChances').textContent = lotteryState.chances;
    document.getElementById('spinBtn').disabled = true;
    
    // 随机选择奖品
    const selectedPrize = selectRandomPrize();
    
    // 将抽中的奖品添加到列表
    lotteryState.wonPrizes.push(selectedPrize);
    
    // 计算转盘停止位置（每个奖品占60度）
    const prizeIndex = prizes.findIndex(p => p.name === selectedPrize.name);
    const targetRotation = 360 * 5 + (prizeIndex * 60) + (Math.random() * 60); // 旋转5圈加上奖品位置和随机偏移
    
    // 获取转盘元素
    const wheel = document.getElementById('prizeWheel');
    
    // 重置转盘位置（无动画）
    wheel.style.transition = 'none';
    wheel.style.transform = `rotate(${lotteryState.currentRotation % 360}deg)`;
    
    // 强制重绘
    wheel.offsetHeight;
    
    // 应用旋转动画
    wheel.style.transition = 'transform 3s cubic-bezier(0.2, 0.8, 0.3, 1)';
    wheel.style.transform = `rotate(${lotteryState.currentRotation + targetRotation}deg)`;
    
    // 更新当前旋转角度
    lotteryState.currentRotation += targetRotation;
    
    // 显示抽奖结果
    setTimeout(() => {
        showLotteryResult(selectedPrize);
        lotteryState.isSpinning = false;
        document.getElementById('spinBtn').disabled = false;
        
        // 如果没有抽奖机会了，显示继续抽奖按钮或查看结果按钮
        if (lotteryState.chances === 0) {
            document.getElementById('spinBtn').textContent = '查看结果';
            document.getElementById('spinBtn').onclick = showLotteryResultScreen;
        }
    }, 3000);
}

// 显示抽奖屏幕
function showLotteryScreen(chances) {
    lotteryState.chances = chances;
    lotteryState.currentRotation = 0; // 重置旋转角度
    lotteryState.wonPrizes = []; // 重置奖品列表
    
    document.getElementById('quizScreen').style.display = 'none';
    document.getElementById('lotteryScreen').style.display = 'block';
    document.getElementById('lotteryChances').textContent = chances;
    
    // 重置按钮状态
    document.getElementById('spinBtn').textContent = '开始抽奖';
    document.getElementById('spinBtn').onclick = spinWheel;
    document.getElementById('spinBtn').disabled = false;
    
    // 重置转盘位置
    const wheel = document.getElementById('prizeWheel');
    wheel.style.transition = 'none';
    wheel.style.transform = 'rotate(0deg)';
    
    // 强制重绘
    setTimeout(() => {
        wheel.style.transition = 'transform 3s cubic-bezier(0.2, 0.8, 0.3, 1)';
    }, 50);
}

// 显示抽奖结果
function showLotteryResult(prize) {
    const resultModal = document.getElementById('lotteryResultModal');
    const resultIcon = document.getElementById('lotteryResultIcon');
    const resultTitle = document.getElementById('lotteryResultTitle');
    const resultText = document.getElementById('lotteryResultText');
    const nextBtn = document.getElementById('lotteryNextBtn');
    
    resultIcon.innerHTML = prize.icon;
    resultIcon.className = 'result-icon correct';
    resultTitle.innerHTML = '恭喜你！';
    resultTitle.className = 'correct';
    
    let message = `你抽中了 <span class="highlight">${prize.name}</span>！`;
    
    if (prize.name === "学习资料") {
        message += `<br><br>学习资料可以帮助你更好地掌握技术知识，继续加油！`;
    } else if (prize.name === "保温杯") {
        message += `<br><br>这是我们的特等奖，恭喜你成为幸运儿！`;
    }
    
    resultText.innerHTML = message;
    
    // 根据剩余抽奖次数设置按钮文本
    if (lotteryState.chances > 0) {
        nextBtn.textContent = '继续抽奖';
        nextBtn.onclick = function() {
            resultModal.style.display = 'none';
        };
    } else {
        nextBtn.textContent = '查看全部结果';
        nextBtn.onclick = function() {
            resultModal.style.display = 'none';
            showLotteryResultScreen();
        };
    }
    
    resultModal.style.display = 'flex';
}

// 从抽奖结果页面返回板块选择
function goBackToCategoryFromResult() {
    document.getElementById('lotteryResultScreen').style.display = 'none';
    document.getElementById('categoryScreen').style.display = 'block';
}
// 随机选择奖品（基于权重）
function selectRandomPrize() {
    // 计算总权重
    const totalWeight = prizes.reduce((sum, prize) => sum + prize.weight, 0);
    
    // 生成随机数
    let random = Math.random() * totalWeight;
    
    // 根据权重选择奖品
    for (const prize of prizes) {
        random -= prize.weight;
        if (random <= 0) {
            return prize;
        }
    }
    
    // 默认返回最后一个奖品（学习资料）
    return prizes[prizes.length - 1];
}

// 从抽奖返回板块选择
function goBackToCategoryFromLottery() {
    document.getElementById('lotteryScreen').style.display = 'none';
    document.getElementById('categoryScreen').style.display = 'block';
}

// 分享结果功能（简单实现）
function shareResults() {
    const prizeCount = lotteryState.wonPrizes.length;
    let message = `我在技术知识问答挑战中抽中了${prizeCount}件奖品！`;
    
    if (prizeCount > 0) {
        message += " 包括：";
        const prizeNames = lotteryState.wonPrizes.map(prize => prize.name);
        message += prizeNames.join("、");
    }
    
    // 尝试使用Web Share API
    if (navigator.share) {
        navigator.share({
            title: '我的抽奖结果',
            text: message,
            url: window.location.href
        }).catch(err => {
            console.log('分享失败:', err);
            fallbackShare(message);
        });
    } else {
        fallbackShare(message);
    }
}

// 备用分享方法
function fallbackShare(message) {
    // 复制到剪贴板
    const textArea = document.createElement('textarea');
    textArea.value = message;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    
    alert('结果已复制到剪贴板，快去分享给朋友吧！');
}