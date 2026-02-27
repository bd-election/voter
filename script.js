/**
 * ১. ফায়ারবেস কনফিগারেশন
 */
const firebaseConfig = {
    apiKey: "AIzaSyAzGK_y9kx5oVFL1-rGTnSDxDvdYoVIqOg",
    authDomain: "bmkf-donation-system.firebaseapp.com",
    databaseURL: "https://bmkf-donation-system-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "bmkf-donation-system",
    storageBucket: "bmkf-donation-system.firebasestorage.app",
    messagingSenderId: "718912081844",
    appId: "1:718912081844:web:98d102b1a6dc07464cace1"
};

if (!firebase.apps.length) { firebase.initializeApp(firebaseConfig); }
const database = firebase.database();

/**
 * ২. গ্লোবাল ভেরিয়েবল ও ডেটা
 */
let currentSearchMode = 'name';
const unionData = {
    "নাগেশ্বরী": ["বামনডাঙ্গা"],
    "ভুরুঙ্গামারী": ["পাথরডুবি", "শিলখুড়ি", "তিলাই", "পাইকেরছড়া", "ভুরুঙ্গামারী", "জয়মনিরহাট", "আন্ধারীঝাড়", "বলদিয়া", "চর-ভূরুঙ্গামারী", "বঙ্গঁসোনাহাট"]
};

// সংখ্যা কনভার্টার (ইংরেজি থেকে বাংলা)
function enToBn(number) {
    if (!number) return "";
    const bnNums = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
    return number.toString().split('').map(char => bnNums[char] || char).join('');
}

function parseToNum(str) {
    if (!str) return null;
    const enStr = str.toString().replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d));
    return parseInt(enStr, 10);
}

function formatToThreeDigitBn(num) {
    let enFormatted = num.toString().padStart(3, '0');
    return enToBn(enFormatted);
}

/**
 * ৩. নেভিগেশন ও মেনু কন্ট্রোল
 */
function openNav() {
    document.getElementById("side-menu").style.width = "260px";
    document.getElementById("menu-overlay").classList.remove("hidden");
}

function closeNav() {
    document.getElementById("side-menu").style.width = "0";
    document.getElementById("menu-overlay").classList.add("hidden");
}

function goToHome() {
    closeNav();
    document.getElementById('home-section').classList.remove('hidden');
    document.getElementById('search-section').classList.add('hidden');
    document.getElementById('resultArea').innerHTML = "";
    resetSearchUI();
}

function resetSearchUI() {
    document.getElementById('input-label').classList.remove('hidden');
    const searchBtn = document.querySelector('button[onclick="searchVoter()"]');
    if (searchBtn) searchBtn.style.display = "block";
    document.getElementById('scanner-wrapper').classList.add('hidden');
    document.getElementById('dynamic-input-area').classList.remove('hidden');
}

/**
 * ৪. ব্যাক বাটন ও পেজ কন্ট্রোল
 */
function showSearchPage(mode) {
    currentSearchMode = mode;
    closeNav();
    resetSearchUI();
    
    history.pushState({ page: 'search' }, "Search", "");
    
    document.getElementById('home-section').classList.add('hidden');
    document.getElementById('search-section').classList.remove('hidden');
    document.getElementById('resultArea').innerHTML = "";
    
    const inputArea = document.getElementById('dynamic-input-area');
    const title = document.getElementById('search-title');
    
    if (mode === 'dob') {
        title.innerText = "জন্ম তারিখ দিয়ে অনুসন্ধান";
        inputArea.innerHTML = `<input type="text" id="searchInput" placeholder="জন্ম তারিখ (উদা: ২৩/০৪/২০০৬)">`;
    } else if (mode === 'name') {
        title.innerText = "নাম দিয়ে অনুসন্ধান";
        inputArea.innerHTML = `<input type="text" id="searchInput" placeholder="ভোটারের নাম লিখুন...">`;
    } else if (mode === 'serial') {
        title.innerText = "সিরিয়াল দিয়ে অনুসন্ধান";
        inputArea.innerHTML = `<input type="number" id="searchInput" placeholder="সিরিয়াল নম্বর দিন...">`;
    }
}

window.onpopstate = function(event) {
    goToHome();
};

/**
 * ৫. ডেভেলপার মডেল
 */
function showDeveloperModal() {
    closeNav();
    document.getElementById('dev-modal').classList.remove('hidden');
}

function closeDevModal() {
    document.getElementById('dev-modal').classList.add('hidden');
}

/**
 * ৬. ড্রপডাউন লজিক
 */
function updateUnions() {
    const upazila = document.getElementById("upazila").value;
    const unionSelect = document.getElementById("union");
    unionSelect.innerHTML = '<option value="">ইউনিয়ন সিলেক্ট করুন</option>';
    if (upazila && unionData[upazila]) {
        unionData[upazila].forEach(u => unionSelect.add(new Option(u, u)));
    }
}

function checkSpecialWard() {
    const union = document.getElementById("union").value;
    const ward = document.getElementById("ward").value;
    const subBox = document.getElementById("subAreaBox");
    if (union === "বামনডাঙ্গা" && ward === "7") {
        subBox.classList.remove('hidden');
    } else {
        subBox.classList.add('hidden');
        document.getElementById("subArea").value = "সাধারণ";
    }
}

/**
 * ৭. মূল অনুসন্ধান লজিক
 */
function searchVoter() {
    const searchQuery = document.getElementById('searchInput') ? document.getElementById('searchInput').value.trim() : "";
    if (!searchQuery) { alert("⚠️ তথ্য দিন!"); return; }
    executeGeneralSearch(searchQuery);
}

function executeGeneralSearch(query) {
    const union = document.getElementById('union').value;
    const ward = document.getElementById('ward').value;
    const genderSelect = document.getElementById('gender').value;
    const subArea = document.getElementById('subArea').value;
    const resultArea = document.getElementById('resultArea');
    
    if (!union) { alert("⚠️ ইউনিয়ন সিলেক্ট করুন!"); return; }
    
    resultArea.innerHTML = `<div class='loader-container'><div class='circle-spinner'></div><span>তথ্য খোঁজা হচ্ছে...</span></div>`;
    
    let dbPath = `voters/${union}/ward_${ward}`;
    if (subArea === "মালিয়ানী") dbPath += "/মালিয়ানী";
    
    database.ref(dbPath).once('value', (snapshot) => {
        resultArea.innerHTML = "";
        let found = false;
        const queryBn = enToBn(query);

        if (snapshot.exists()) {
            snapshot.forEach((genderNode) => {
                if (genderSelect === "সব" || genderNode.key === genderSelect) {
                    genderNode.forEach((voterNode) => {
                        const d = voterNode.val();
                        if (!d) return;
                        
                        let isMatch = false;
                        if (currentSearchMode === 'serial') {
                            isMatch = (parseToNum(voterNode.key) === parseToNum(query));
                        } else if (currentSearchMode === 'name') {
                            isMatch = (d.name || "").includes(query);
                        } else if (currentSearchMode === 'dob') {
                            isMatch = (d.dob || "").includes(query) || (d.dob || "").includes(queryBn);
                        }
                        
                        if (isMatch) {
                            found = true;
                            const displaySerial = formatToThreeDigitBn(parseToNum(voterNode.key));
                            resultArea.innerHTML += `
                                <div class="voter-card">
                                    <span class="name-tag">${displaySerial}. ${d.name}</span>
                                    <div class="info-grid">
                                        <div class="info-item"><b>আইডি</b>${d.voter_id || 'N/A'}</div>
                                        <div class="info-item"><b>জন্ম তারিখ</b>${d.dob || 'N/A'}</div>
                                        <div class="info-item"><b>পিতা</b>${d.father || 'N/A'}</div>
                                        <div class="info-item"><b>মাতা</b>${d.mother || 'N/A'}</div>
                                    </div>
                                </div>`;
                        }
                    });
                }
            });
        }
        if (!found) resultArea.innerHTML = "<div class='loader' style='color:red; text-align:center; padding: 20px;'>দুঃখিত, কোনো তথ্য মেলেনি।</div>";
    });
}

/**
 * ৮. এনআইডি বারকোড স্ক্যানার লজিক
 */
const html5QrCode = new Html5Qrcode("reader");
const qrInputFile = document.getElementById('qr-input-file');

function startScanner() {
    history.pushState({ page: 'scanner' }, "Scanner", "");
    currentSearchMode = 'dob';
    closeNav();

    document.getElementById('home-section').classList.add('hidden');
    document.getElementById('search-section').classList.remove('hidden');
    document.getElementById('scanner-wrapper').classList.remove('hidden');
    
    document.getElementById('search-title').innerText = "NID বারকোড স্ক্যান করুন";
    document.getElementById('dynamic-input-area').classList.add('hidden'); 
    document.getElementById('input-label').classList.add('hidden'); 
    
    const searchBtn = document.querySelector('button[onclick="searchVoter()"]');
    if (searchBtn) searchBtn.style.display = "none";
}

qrInputFile.addEventListener('change', e => {
    if (e.target.files.length === 0) return;
    const imageFile = e.target.files[0];
    const resultArea = document.getElementById('resultArea');
    const loadingSpinner = document.getElementById('loading-spinner');
    
    resultArea.innerHTML = `<div class='loader-container'><div class='circle-spinner'></div><span>বারকোড পড়া হচ্ছে...</span></div>`;
    loadingSpinner.classList.remove('hidden');

    html5QrCode.scanFile(imageFile, true)
        .then(decodedText => {
            loadingSpinner.classList.add('hidden');
            processBarcodeData(decodedText);
        })
        .catch(err => {
            loadingSpinner.classList.add('hidden');
            resultArea.innerHTML = "<div style='color:red; text-align:center;'>❌ বারকোড পড়া যায়নি! আবার চেষ্টা করুন।</div>";
        });
});

function processBarcodeData(data) {
    const monthMap = {
        'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
        'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
    };

    // আপনার বারকোড ফরম্যাট অনুযায়ী (<DOB>23 Apr 2006</DOB>) জন্ম তারিখ খোঁজা
    const dobMatch = data.match(/<DOB>(\d{1,2})\s([a-zA-Z]{3})\s(\d{4})<\/DOB>/) || 
                     data.match(/(\d{1,2})\s([a-zA-Z]{3})\s(\d{4})/);

    if (dobMatch) {
        let day = dobMatch[1].padStart(2, '0');
        let monthName = dobMatch[2];
        let year = dobMatch[3];
        let monthNum = monthMap[monthName] || "00";
        
        const fullDob = `${day}/${monthNum}/${year}`; 
        
        playSuccessSound();

        // সরাসরি সার্চ শুরু (সবুজ বক্সে তারিখ দেখানো হাইড করা হয়েছে)
        executeGeneralSearch(fullDob);
    } else {
        const altMatch = data.match(/(\d{4})-(\d{2})-(\d{2})/) || data.match(/(\d{4})(\d{2})(\d{2})/);
        if (altMatch) {
            executeGeneralSearch(`${altMatch[3]}/${altMatch[2]}/${altMatch[1]}`);
        } else {
            alert("⚠️ বারকোডে সঠিক জন্ম তারিখ খুঁজে পাওয়া যায়নি।");
        }
    }
}

function playSuccessSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.2);
    } catch (e) { console.log("Sound error"); }
}
/**
 * ৯. নতুন অতিরিক্ত ফাংশনসমূহ
 */

// ডার্ক থিম টগল
function toggleDarkMode() {
    const toggle = document.getElementById('dark-mode-toggle');
    if (toggle.checked) {
        document.body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'true');
    } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'false');
    }
}

// পেজ লোড হওয়ার সময় সুইচের পজিশন ঠিক করা
window.addEventListener('DOMContentLoaded', (event) => {
    const savedTheme = localStorage.getItem('darkMode');
    const toggle = document.getElementById('dark-mode-toggle');
    
    if (savedTheme === 'true') {
        document.body.classList.add('dark-mode');
        if (toggle) toggle.checked = true;
    }
});


// অ্যাপ শেয়ার (Web Share API ব্যবহার করে)
function shareApp() {
    if (navigator.share) {
        navigator.share({
            title: 'ভোটার পোর্টাল অ্যাপ',
            text: 'সহজেই ভোটার তথ্য অনুসন্ধান এবং এনআইডি স্ক্যান করতে এই অ্যাপটি ব্যবহার করুন।',
            url: window.location.href
        }).then(() => console.log('সফলভাবে শেয়ার হয়েছে'))
          .catch((error) => console.log('শেয়ার করা যায়নি', error));
    } else {
        alert("আপনার ব্রাউজারে শেয়ার অপশনটি সাপোর্ট করছে না। লিংকটি কপি করে শেয়ার করুন: " + window.location.href);
    }
}

// ব্যবহারের নিয়ম দেখানোর জন্য একটি সিম্পল এলার্ট বা মডেল
function showInstructions() {
    const rules = `
    কিভাবে ব্যবহার করবেন:
    ১. প্রথমে উপজেলা ও ইউনিয়ন সিলেক্ট করুন।
    ২. নাম, জন্ম তারিখ বা সিরিয়াল দিয়ে সার্চ করুন।
    ৩. এনআইডি স্ক্যান করতে মেনু থেকে 'স্ক্যান করুন' বাটনে ক্লিক করে পিছনের বারকোডের ছবি তুলুন।
    ৪. সঠিক ফলাফল পেতে পরিষ্কার ছবি আপলোড করুন।
    `;
    alert(rules);
}

// অ্যাপ থেকে বের হওয়া (ব্রাউজারে হোমপেজে নিয়ে যাবে)
function exitApp() {
    if (confirm("আপনি কি অ্যাপ থেকে বের হয়ে যেতে চান?")) {
        window.close(); // যদি উইন্ডোটি স্ক্রিপ্ট দিয়ে ওপেন করা হয়
        window.location.href = "about:blank"; // বিকল্প হিসেবে ফাঁকা পেজ
    }
}

// পেজ লোড হওয়ার সময় ডার্ক মোড চেক করা
window.onload = function() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
};

let deferredPrompt;
const slider = document.getElementById('install-slider');
const installBtn = document.getElementById('install-btn');
const closeBtn = document.getElementById('close-slider');

window.addEventListener('beforeinstallprompt', (e) => {
    // ডিফল্ট প্রম্পট বন্ধ করা
    e.preventDefault();
    deferredPrompt = e;
    // ওয়েবসাইট লোড হওয়ার ৩ সেকেন্ড পর স্লাইডার দেখাবে
    setTimeout(() => {
        slider.classList.add('show-slider');
    }, 3000);
});

installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            console.log('User installed the app');
        }
        deferredPrompt = null;
        slider.classList.remove('show-slider');
    }
});

closeBtn.addEventListener('click', () => {
    slider.classList.remove('show-slider');
});
