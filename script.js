// 회원 정보를 저장할 객체. 실제 서비스에서는 서버와 연동됨
let users = {};

// ----------------------------------------------------
// UI 제어 기능
// ----------------------------------------------------

// 화면 전환
function showSection(sectionId) {
    document.querySelectorAll("section").forEach(sec => {
        sec.classList.remove("active");
    });
    document.getElementById(sectionId + "Section").classList.add("active");
    toggleDropdown(true);

    if (sectionId === 'profile') {
        updateProfilePage();
    }
}

// 드롭다운 메뉴 토글
function toggleDropdown(forceClose = false) {
    const menu = document.getElementById("dropdownMenu");
    if (forceClose) {
        menu.style.display = "none";
    } else {
        menu.style.display = menu.style.display === "flex" ? "none" : "flex";
    }
}

// 로고 클릭 시 메인 화면으로 이동
function goToMainAndCloseDropdown() {
    showSection('main');
    toggleDropdown(true);
}

// 로그인과 회원가입 폼을 보여주는 함수
function showLogin() {
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("signupForm").style.display = "none";
}

function showSignup() {
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("signupForm").style.display = "block";
}

// ----------------------------------------------------
// 게시판 기능
// ----------------------------------------------------

let questions = [
    {subject:"국어",title:"이 문법 맞나요?"},{subject:"수학",title:"미분 설명 부탁"},{subject:"영어",title:"시제 구분 도와주세요"}
];

function renderQuestions(filter) {
    const list = document.getElementById("questionList");
    list.innerHTML = "";
    questions.filter(q => filter === "전체" || q.subject === filter).forEach(q => {
        const li = document.createElement("li");
        li.innerText = `[${q.subject}] ${q.title}`;
        list.appendChild(li);
    });
}

function filterQuestions(subject) {
    document.querySelectorAll(".subject-buttons button").forEach(btn => {
        btn.classList.remove("active");
        if (btn.innerText === subject) btn.classList.add("active");
    });
    renderQuestions(subject);
}

function addQuestion() {
    // 로그인 상태 확인 및 알림 추가
    const loggedInUser = localStorage.getItem('loggedInUser');
    if (!loggedInUser) {
        alert("로그인해야 질문을 작성할 수 있습니다.");
        return;
    }

    const title = prompt("질문 제목은?"), subject = prompt("과목은? (국어, 수학, 영어, 과학, 사회, 기타)");
    if (title && subject) {
        questions.push({subject, title});
        filterQuestions(subject);
    }
}

// ----------------------------------------------------
// 타이머/미션/점수 기능
// ----------------------------------------------------

let currentTime = 0, totalTime = 0, bestTime = 0, interval = null;
let dailyTarget = 30 * 60; // 30분
let studyLog = {
    dailyTime: 0,
    consecutiveDays: 0,
    lastUpdate: null
};

// localStorage에서 studyLog 불러오기
function loadStudyLog() {
    const savedLog = localStorage.getItem('studyLog');
    if (savedLog) {
        studyLog = JSON.parse(savedLog);
    }
}
// localStorage에 studyLog 저장
function saveStudyLog() {
    localStorage.setItem('studyLog', JSON.stringify(studyLog));
}

function setMissionTexts() {
    const dailyMinutes = 30, weeklyDays = 3, weeklyMinutes = 30;
    document.getElementById("dailyMissionText").textContent = `오늘의 미션: ${dailyMinutes}분 공부하기`;
    document.getElementById("weeklyMissionText").textContent = `이번 주 미션: ${weeklyDays}일 연속 ${weeklyMinutes}분 공부`;
}
setMissionTexts();

function checkConsecutiveDays() {
    const today = new Date().toISOString().slice(0, 10);
    if (studyLog.lastUpdate) {
        const lastDate = new Date(studyLog.lastUpdate);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (studyLog.lastUpdate === today) {
            // 이미 오늘 기록이 있음
        } else if (lastDate.toISOString().slice(0, 10) === yesterday.toISOString().slice(0, 10)) {
            // 어제 공부한 경우
            studyLog.consecutiveDays++;
        } else {
            // 연속 기록 끊김
            studyLog.consecutiveDays = 0;
        }
    }
    studyLog.lastUpdate = today;
    saveStudyLog();
}

function toggleStartPause() {
    const btn = document.getElementById("startPauseBtn");
    if (interval) {
        clearInterval(interval);
        interval = null;
        btn.textContent = "▶ 시작";
        // 타이머 멈출 때 일일 미션 달성 여부 확인
        if (currentTime >= dailyTarget) {
            checkConsecutiveDays();
        } else {
            // 하루 목표를 채우지 못했으면 연속 기록 리셋
            studyLog.consecutiveDays = 0;
            saveStudyLog();
        }
    } else {
        btn.textContent = "⏸ 정지";
        interval = setInterval(() => {
            currentTime++;
            totalTime++;
            if (currentTime > bestTime) bestTime = currentTime;
            updateTimer();
        }, 1000);
    }
}

function updateMissionProgress() {
    const dailyProgress = Math.min((currentTime / dailyTarget) * 100, 100);
    const weeklyProgress = Math.min((studyLog.consecutiveDays / 3) * 100, 100);

    // 일간 미션
    document.getElementById("dailyMissionPercent").textContent = `${dailyProgress.toFixed(1)}%`;
    document.getElementById("dailyMissionProgress").style.transform = `scaleX(${dailyProgress / 100})`;
    if (dailyProgress >= 100) {
        addScore(50, "일간 미션 달성!");
        // UI 변경: 진행 바 숨기고 완료 텍스트 표시
        document.getElementById("dailyMissionText").textContent = "일간 미션 완료!";
        document.getElementById("dailyMissionBox").style.backgroundColor = "#4A90E2";
        document.getElementById("dailyMissionText").style.color = "white";
        document.getElementById("dailyMissionPercent").style.display = "none";
        document.getElementById("dailyMissionProgress").style.display = "none";
        
        // 미션 초기화 (다음 미션을 위해)
        dailyTarget += 30 * 60;
        currentTime = 0;
    }
    
    // 주간 미션
    document.getElementById("weeklyMissionPercent").textContent = `${weeklyProgress.toFixed(1)}%`;
    document.getElementById("weeklyMissionProgress").style.transform = `scaleX(${weeklyProgress / 100})`;
    if (weeklyProgress >= 100) {
        addScore(200, "주간 미션 달성!");
        // UI 변경: 진행 바 숨기고 완료 텍스트 표시
        document.getElementById("weeklyMissionText").textContent = "주간 미션 완료!";
        document.getElementById("weeklyMissionBox").style.backgroundColor = "#4A90E2";
        document.getElementById("weeklyMissionText").style.color = "white";
        document.getElementById("weeklyMissionPercent").style.display = "none";
        document.getElementById("weeklyMissionProgress").style.display = "none";
        
        // 미션 초기화
        studyLog.consecutiveDays = 0;
        saveStudyLog();
    }
}

function updateTimer() {
    const text = document.getElementById("timeText");
    const totalDisplay = document.getElementById("totalTimeDisplay");
    const bestDisplay = document.getElementById("bestTimeDisplay");

    const min = String(Math.floor(currentTime / 60)).padStart(2, "0");
    const sec = String(currentTime % 60).padStart(2, "0");
    text.textContent = `${min}:${sec}`;

    const th = String(Math.floor(totalTime / 3600)).padStart(2, "0");
    const tm = String(Math.floor((totalTime % 3600) / 60)).padStart(2, "0");
    const ts = String(totalTime % 60).padStart(2, "0");
    totalDisplay.textContent = `누적 공부 시간: ${th}:${tm}:${ts}`;

    const bh = String(Math.floor(bestTime / 3600)).padStart(2, "0");
    const bm = String(Math.floor((bestTime % 3600) / 60)).padStart(2, "0");
    const bs = String(bestTime % 60).padStart(2, "0");
    bestDisplay.textContent = `최고 공부 시간: ${bh}:${bm}:${bs}`;

    // 1분(60초)마다 점수 2점 추가
    if (currentTime > 0 && currentTime % 60 === 0) {
        addScore(2, "타이머 공부 1분 달성!");
    }
}

function addScore(value, msg) {
    const loggedInUser = localStorage.getItem('loggedInUser');
    if (loggedInUser) {
        let userScore = parseInt(localStorage.getItem(`${loggedInUser}_score`)) || 0;
        userScore += value;
        localStorage.setItem(`${loggedInUser}_score`, userScore);
        updateHeaderDisplay();
        updateProfilePage();
    }
    console.log(msg);
}

// ----------------------------------------------------
// 로그인/로그아웃/프로필 기능
// ----------------------------------------------------

function loginUser(username) {
    localStorage.setItem('loggedInUser', username);
    showSection('main');
    updateUI();
}

function logoutUser() {
    localStorage.removeItem('loggedInUser');
    showSection('main');
    updateUI();
}

function updateHeaderDisplay() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const userInfoDiv = document.getElementById('userInfo');
    const authStatusDiv = document.getElementById('authStatus');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const usernameDisplay = document.getElementById('usernameDisplay');

    if (loggedInUser) {
        const userScore = parseInt(localStorage.getItem(`${loggedInUser}_score`)) || 0;
        userInfoDiv.style.display = 'block';
        authStatusDiv.style.display = 'none';
        usernameDisplay.textContent = `${loggedInUser}님`;
        scoreDisplay.textContent = `점수: ${userScore}`;
    } else {
        userInfoDiv.style.display = 'block';
        authStatusDiv.style.display = 'none';
        usernameDisplay.textContent = '비회원';
        scoreDisplay.textContent = '점수: 0';
    }
}

function updateDropdownLinks() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const authLink = document.getElementById('authLink');
    const profileLink = document.getElementById('profileLink');
    const shopLink = document.getElementById('shopLink');
    const logLink = document.getElementById('logLink');

    if (loggedInUser) {
        authLink.style.display = 'none';
        profileLink.style.display = 'block';
        shopLink.style.display = 'block';
        logLink.style.display = 'block';
    } else {
        authLink.style.display = 'block';
        profileLink.style.display = 'none';
        shopLink.style.display = 'none';
        logLink.style.display = 'none';
    }
}

function updateProfilePage() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const profileName = document.getElementById('profileName');
    const profileScore = document.getElementById('profileScore');

    if (loggedInUser) {
        const userScore = parseInt(localStorage.getItem(`${loggedInUser}_score`)) || 0;
        profileName.textContent = `이름: ${loggedInUser}`;
        profileScore.textContent = `점수: ${userScore}`;
    }
}

function updateUI() {
    updateHeaderDisplay();
    updateDropdownLinks();
    updateProfilePage();
}

// ----------------------------------------------------
// 로그인 및 회원가입
// ----------------------------------------------------

function handleLogin() {
    const username = document.getElementById('loginId').value;
    const password = document.getElementById('loginPw').value;

    if (username.length < 2 || username.length > 15) {
        alert('아이디는 2자 이상 15자 이하로 입력해주세요.');
        return;
    }
    if (password.length < 4 || password.length > 20) {
        alert('비밀번호는 4자 이상 20자 이하로 입력해주세요.');
        return;
    }

    if (users[username] === password) {
        loginUser(username);
    } else {
        alert('아이디 또는 비밀번호가 올바르지 않습니다.');
    }
}

function handleSignup() {
    const username = document.getElementById('signupId').value;
    const password = document.getElementById('signupPw').value;
    const passwordConfirm = document.getElementById('signupPwConfirm').value;

    if (username.length < 2 || username.length > 15) {
        alert('아이디는 2자 이상 15자 이하로 입력해주세요.');
        return;
    }
    if (password.length < 4 || password.length > 20) {
        alert('비밀번호는 4자 이상 20자 이하로 입력해주세요.');
        return;
    }

    if (username && password && passwordConfirm) {
        if (password === passwordConfirm) {
            if (users[username]) {
                alert('이미 존재하는 아이디입니다.');
                return;
            }
            users[username] = password;
            alert(`${username}님, 회원가입이 완료되었습니다!`);
            showLogin();
        } else {
            alert('비밀번호가 일치하지 않습니다.');
        }
    } else {
        alert('모든 정보를 입력해주세요.');
    }
}

// ----------------------------------------------------
// 초기 실행
// ----------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("mainSection").classList.add("active");
    loadStudyLog();
    updateUI();
    renderQuestions("전체");
    updateMissionProgress();
});