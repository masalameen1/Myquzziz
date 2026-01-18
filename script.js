
document.addEventListener('DOMContentLoaded', () => {
    // Entrance animations
    const cards = document.querySelectorAll('.subject-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.animation = `fadeInUp 0.5s ease-out forwards ${index * 0.1 + 0.5}s`;
    });

    // Input effects
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('focus', () => input.parentElement.classList.add('active'));
        input.addEventListener('blur', () => input.parentElement.classList.remove('active'));
    });

    checkUrlAccess();

    // Initialize Clock
    updateClock();
    setInterval(updateClock, 1000);

    // Listen for back button to close modals
    window.addEventListener('popstate', (event) => {
        if (document.querySelector('.modal.active')) {
            closeModal(true); // pass true to indicate we don't need to go back again
        }
    });

    // Close search dropdown when clicking outside
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('search-results-dropdown');
        const searchInput = document.getElementById('site-search');
        if (dropdown && !dropdown.contains(e.target) && e.target !== searchInput) {
            dropdown.classList.remove('active');
        }
    });
});

function updateClock() {
    const clockElements = document.querySelectorAll('#live-clock');
    const now = new Date();
    const timeStr = now.toLocaleTimeString('ar-EG', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockElements.forEach(el => el.innerText = timeStr);

    // Update greeting based on time
    const greetingEl = document.getElementById('welcome-msg');
    if (greetingEl) {
        const hour = now.getHours();
        if (hour < 12) greetingEl.innerText = 'صباح الخير والهمة العالية! ☀️';
        else if (hour < 18) greetingEl.innerText = 'طاب يومك بكل خير ونجاح! ✨';
        else greetingEl.innerText = 'مساء الإبداع والتفوق! 🌙';
    }
}

// Search Engine Logic
function searchSite() {
    const query = document.getElementById('site-search').value.trim().toLowerCase();
    const dropdown = document.getElementById('search-results-dropdown');

    if (!query) {
        dropdown.classList.remove('active');
        dropdown.innerHTML = '';
        // Reset subject cards visibility
        document.querySelectorAll('.subject-card').forEach(card => card.style.display = 'block');
        return;
    }

    dropdown.classList.add('active');
    let resultsHTML = '';

    // 1. Search Subjects (UI Elements)
    const subjectCards = document.querySelectorAll('.subject-card');
    let subjectMatches = 0;
    subjectCards.forEach(card => {
        const title = card.querySelector('h3').innerText.toLowerCase();
        const subjectId = card.dataset.subject;
        const icon = card.querySelector('.card-icon').innerText;

        if (title.includes(query)) {
            resultsHTML += `
                <div class="result-item" onclick="openTool('${subjectId}'); hideSearch();">
                    <span class="result-icon">${icon}</span>
                    <div class="result-info">
                        <div class="result-title">${card.querySelector('h3').innerText}</div>
                        <span class="result-type">مادة تعليمية</span>
                    </div>
                </div>
            `;
            card.style.display = 'block';
            subjectMatches++;
        } else {
            card.style.display = 'none';
        }
    });

    // 2. Search Exams (LocalStorage)
    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    exams.forEach(ex => {
        if (ex.title.toLowerCase().includes(query) || (ex.code && String(ex.code).includes(query))) {
            resultsHTML += `
                <div class="result-item" onclick="viewExamDetails('${ex.code}'); hideSearch();">
                    <span class="result-icon">📝</span>
                    <div class="result-info">
                        <div class="result-title">${ex.title}</div>
                        <span class="result-type">اختبار (#${ex.code})</span>
                    </div>
                </div>
            `;
        }
    });

    // 3. Search Students (LocalStorage - Classes)
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    classes.forEach(cls => {
        if (cls.students) {
            cls.students.forEach(std => {
                if (std.name.toLowerCase().includes(query) || (std.email && std.email.toLowerCase().includes(query))) {
                    resultsHTML += `
                        <div class="result-item" onclick="viewStudentDetails('${cls.id}'); hideSearch();">
                            <span class="result-icon">👤</span>
                            <div class="result-info">
                                <div class="result-title">${std.name}</div>
                                <span class="result-type">طالب في شعبة ${cls.name}</span>
                            </div>
                        </div>
                    `;
                }
            });
        }
    });

    if (!resultsHTML) {
        resultsHTML = '<div class="result-item"><div class="result-info" style="text-align:center; color:#999; padding:10px;">لا توجد نتائج مطابقة</div></div>';
    }

    dropdown.innerHTML = resultsHTML;

    // If no subject matches, hide the grid divider
    const divider = document.querySelector('.divider');
    if (divider) divider.style.display = (subjectMatches > 0) ? 'block' : 'none';
}

function hideSearch() {
    const dropdown = document.getElementById('search-results-dropdown');
    dropdown.classList.remove('active');
    document.getElementById('site-search').value = '';
}

function viewExamDetails(code) {
    if (typeof openShareModal === 'function') {
        openShareModal(code);
    } else {
        alert('كود الاختبار: ' + code);
    }
}

function viewStudentDetails(classId) {
    if (typeof openClassModal === 'function') {
        openClassModal();
        // Select the class after a short delay to allow modal to render
        setTimeout(() => {
            if (typeof selectClass === 'function') {
                selectClass(Number(classId));
            }
        }, 300);
    }
}

function selectSubject(element) {
    document.querySelectorAll('.subject-card').forEach(c => {
        c.style.transform = 'translateY(0)';
        c.querySelector('.fill').style.width = '0%';
    });

    element.style.transform = 'scale(1.05)';
    element.querySelector('.fill').style.width = '100%';
}

// Modal System
function openTool(toolName) {
    let modalId = `${toolName}-modal`;

    // Logic to identify subject for exam checking
    let subject = toolName;
    if (toolName === 'science-folders') subject = 'science';

    // Check if it's a generic subject or needs generic modal
    const specificTools = ['math', 'science-folders'];
    if (!specificTools.includes(toolName)) {
        modalId = 'generic-modal';
        const titleMap = {
            'islamic': 'التربية الإسلامية',
            'arabic': 'اللغة العربية',
            'english': 'اللغة الإنجليزية',
            'engineering-mech': 'الهندسة الميكانيكية',
            'engineering-elec': 'الهندسة الكهربائية',
            'computer': 'الحاسب الآلي'
        };
        const title = titleMap[toolName] || 'المادة';
        document.getElementById('generic-modal-title').innerText = title;
        // Store current subject for exam filtering
        document.getElementById('generic-modal').dataset.subject = toolName;
    } else {
        const modal = document.getElementById(modalId);
        if (modal) modal.dataset.subject = subject;
    }

    const modal = document.getElementById(modalId);
    if (!modal) return;

    document.getElementById('modal-overlay').classList.add('active');
    modal.classList.add('active');

    // Push state for back-button support
    history.pushState({ modalOpen: true }, "");

    // Check and render available exams for this subject
    checkForExams(subject, modalId);
}

function checkForExams(subject, modalId) {
    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    const subjectExams = exams.filter(e => e.subject === subject);

    const containerClass = 'available-exams-section';
    // Remove old section if exists
    const oldSection = document.querySelector(`#${modalId} .${containerClass}`);
    if (oldSection) oldSection.remove();

    if (subjectExams.length > 0) {
        const section = document.createElement('div');
        section.className = containerClass;
        section.style.marginTop = '20px';
        section.style.padding = '15px';
        section.style.background = '#f1f2f6';
        section.style.borderRadius = '12px';

        section.innerHTML = `
            <h3 style="margin-bottom:10px;color:var(--accent-color)">📝 الاختبارات المتاحة</h3>
            <div class="exams-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap:15px;">
                ${subjectExams.map(ex => `
                    <div class="exam-card-mini" style="background:white; padding:15px; border-radius:15px; box-shadow:0 4px 15px rgba(0,0,0,0.05); position:relative; border:1px solid #eee;">
                        <div style="position:absolute; top:-10px; left:10px; background:var(--primary-gradient); color:white; padding:2px 10px; border-radius:10px; font-size:0.7rem; font-weight:bold;"># ${ex.code || '---'}</div>
                        <h4 style="margin:10px 0; font-size:1rem; color:var(--text-main);">${ex.title}</h4>
                        <div style="display:flex; gap:8px; flex-direction:column;">
                            <button onclick='startExam(${JSON.stringify(ex)})' class="action-btn share-btn" style="width:100%; font-size:0.8rem; border-radius:10px;">▶️ معاينة الاختبار</button>
                            <button onclick="openShareModal('${ex.code}')" class="action-btn small" style="width:100%; font-size:0.75rem; background:#f0f0ff; color:#6c5ce7; border:1px dashed #6c5ce7; border-radius:10px;">🔗 رابط المشاركة</button>
                            <button onclick="exportExamToBank(${ex.id})" class="action-btn small" style="width:100%; font-size:0.75rem; background:#fff; color:#888; border:1px solid #eee; border-radius:10px;">🏦 حفظ للبنك</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Append to suitable place
        const modalContent = document.querySelector(`#${modalId} > div:last-child`); // Append to last content div
        if (modalContent) modalContent.appendChild(section);
    }
}

// Student Taking Exam Logic
let currentActiveExam = null;

function startExam(exam) {
    currentActiveExam = exam;
    closeModal(); // Close subject modal

    // Verify Student Name
    const studentName = document.getElementById('studentName').value;
    if (!studentName) {
        alert('الرجاء إدخال اسم الطالب في الصفحة الرئيسية أولاً');
        return;
    }

    const modal = document.getElementById('take-exam-modal');
    document.getElementById('student-exam-title').innerText = exam.title;

    const body = document.getElementById('exam-paper-body');
    body.innerHTML = exam.questions.map((q, i) => `
        <div class="exam-question-card" style="background:#fff;padding:20px;margin-bottom:15px;border-radius:12px;box-shadow:0 2px 5px rgba(0,0,0,0.05);">
            <h4 style="margin-bottom:15px;">${i + 1}. ${q.text}</h4>
            <div class="exam-options">
                ${q.options.map((opt, optIdx) => `
                    <label style="display:block;margin:10px 0;cursor:pointer;">
                        <input type="radio" name="q-${q.id}" value="${optIdx}">
                        <span style="margin-right:10px;">${opt}</span>
                    </label>
                `).join('')}
            </div>
        </div>
    `).join('');

    document.getElementById('modal-overlay').classList.add('active');
    modal.classList.add('active');
}

function submitExam() {
    if (!currentActiveExam) return;

    const studentName = document.getElementById('studentName').value || 'طالب مجهول';
    let correctCount = 0;
    const answers = [];

    // Grading
    currentActiveExam.questions.forEach(q => {
        const selected = document.querySelector(`input[name="q-${q.id}"]:checked`);
        const userAns = selected ? parseInt(selected.value) : -1;

        answers.push(userAns);
        if (userAns === q.correctIndex) correctCount++;
    });

    const score = Math.round((correctCount / currentActiveExam.questions.length) * 100);

    // Save Result
    const result = {
        id: Date.now(),
        examId: currentActiveExam.id,
        examTitle: currentActiveExam.title,
        subject: currentActiveExam.subject,
        studentName: studentName,
        score: score,
        answers: answers,
        date: new Date().toISOString().split('T')[0],
        status: 'completed'
    };

    const allResults = JSON.parse(localStorage.getItem('exam_results') || '[]');
    allResults.push(result);
    localStorage.setItem('exam_results', JSON.stringify(allResults));

    // Feedback
    alert(`👏 أحسنت يا ${studentName}!\n\nنتيجتك هي: ${score}%`);
    closeModal();
    currentActiveExam = null;
}

// Upload Logic
function triggerUpload(type) {
    const typeName = type === 'video' ? 'فيديو' : type === 'file' ? 'ملف' : 'صوت';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = type === 'video' ? 'video/*' : type === 'audio' ? 'audio/*' : '*/*';
    input.onchange = e => {
        const file = e.target.files[0];
        if (file) {
            alert(`تم رفع ${typeName} بنجاح:\n${file.name}`);
        }
    };
    input.click();
}

function closeModal(fromPopState = false) {
    document.getElementById('modal-overlay').classList.remove('active');
    document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));

    // If we closed the modal manually (not via back button), we should pop the state
    if (!fromPopState && history.state && history.state.modalOpen) {
        history.back();
    }
}

// Resource Rendering System
function renderSubjectResources(subject) {
    // 1. Clear old resources depending on the active modal
    let container = null;
    let modalId = '';

    // Determine active modal based on subject
    if (subject === 'math') modalId = 'math-modal';
    else if (subject === 'science' || subject === 'chemistry' || subject === 'physics') modalId = 'science-folders-modal';
    else if (subject === 'engineering' || subject.startsWith('engineering-')) modalId = 'engineering-folders-modal';
    else modalId = 'generic-modal';

    const modal = document.getElementById(modalId);
    if (!modal) return;

    // Find or create resources-view container
    let view = modal.querySelector('.resources-view');
    if (!view) {
        view = document.createElement('div');
        view.className = 'resources-view';
        view.style.marginTop = '15px';
        view.style.padding = '15px';
        view.style.borderTop = '2px solid #f1f2f6';

        // Append before upload-section if exists, or at end
        const uploadSec = modal.querySelector('.upload-section');
        if (uploadSec) modal.insertBefore(view, uploadSec);
        else modal.appendChild(view);
    }

    // Get Resources
    const resources = JSON.parse(localStorage.getItem('resources') || '{}');
    const list = resources[subject] || [];

    view.innerHTML = `
        <h4 style="color:#2d3436; margin-bottom:10px;">📂 المحتوى التعليمي والملفات (${subject})</h4>
        ${list.length === 0 ? '<p style="color:#999;font-size:0.9rem;">لا يوجد محتوى مضاف حتى الآن</p>' : ''}
        <ul style="list-style:none; padding:0;">
            ${list.map(r => `
                <li style="display:flex; justify-content:space-between; align-items:center; background:#f9f9f9; padding:8px 12px; margin-bottom:5px; border-radius:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span>${r.type === 'video' ? '📹' : r.type === 'image' ? '🖼️' : r.type === 'link' ? '🔗' : '📄'}</span>
                        <a href="${r.type === 'link' ? r.val : '#'}" target="_blank" style="text-decoration:none; color:#2d3436; font-weight:bold;">
                            ${r.title || r.val}
                        </a>
                        <small style="color:#888;">${r.date}</small>
                    </div>
                    <button onclick="deleteResource('${subject}', ${r.id})" style="color:red; border:none; background:none; cursor:pointer;" title="حذف">🗑️</button>
                </li>
            `).join('')}
        </ul>
    `;
}

function deleteResource(subject, id) {
    if (!confirm('حذف هذا الملف؟')) return;
    const resources = JSON.parse(localStorage.getItem('resources') || '{}');
    if (resources[subject]) {
        resources[subject] = resources[subject].filter(r => r.id !== id);
        localStorage.setItem('resources', JSON.stringify(resources));
        renderSubjectResources(subject); // Re-render
    }
}

// Updated selectFolder Logic to View Content
function selectFolder(folderName) {
    // Instead of closing, we show content for this sub-folder
    // 1. Identify parent modal
    const isScience = ['chemistry', 'physics', 'biology'].includes(folderName);
    const modalId = isScience ? 'science-folders-modal' : 'engineering-folders-modal';

    const modal = document.getElementById(modalId);
    if (modal) {
        // Update header or show breadcrumb?
        // Simple: Just render resources for this specific folder key
        modal.querySelector('h2').innerText = `📂 ${folderName === 'mechanics' ? 'الميكانيك' : folderName === 'electrical' ? 'الكهرباء' : folderName}`;

        // Update dataset so uploads go to this folder
        modal.dataset.subject = folderName;

        // Render resources
        renderSubjectResources(folderName);

        alert(`تم الدخول إلى مجلد: ${folderName}\nيمكنك الآن استعراض وإضافة الملفات.`);
    }
}

// Override openTool to render resources
const originalOpenTool = openTool;
openTool = function (toolName) {
    originalOpenTool(toolName);

    // Map toolName to resource subject key logic
    let subject = toolName;
    if (toolName === 'science-folders') subject = 'science';
    // Generic modal handles its dataset in original function

    // Wait for modal to open then render
    setTimeout(() => {
        // If it's a generic modal, get the subject from dataset which originalOpenTool updated
        const activeModal = document.querySelector('.modal.active');
        if (activeModal && activeModal.id === 'generic-modal') {
            subject = activeModal.dataset.subject;
        }
        renderSubjectResources(subject);
    }, 100);
};

// Start Exam logic...
// currentActiveExam is already declared at line 121


function appendCalc(val) {
    const display = document.getElementById('calc-display');
    display.value += val;
}

function clearCalc() {
    document.getElementById('calc-display').value = '';
}

function calculate() {
    const display = document.getElementById('calc-display');
    try {
        display.value = eval(display.value);
    } catch {
        display.value = 'Error';
        setTimeout(clearCalc, 1000);
    }
}

// Exam Builder Logic
let currentQuestions = [];
let currentRubric = [];

function openExamBuilder() {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('exam-builder-modal').classList.add('active');
    history.pushState({ modalOpen: true }, "");
    // Reset Data
    currentQuestions = [];
    currentRubric = [];
    document.getElementById('rubric-body').innerHTML = '';

    // Reset inputs
    document.getElementById('exam-title').value = '';
    document.getElementById('exam-start-date').value = '';
    document.getElementById('exam-end-date').value = '';
    document.getElementById('exam-duration').value = '30';
    document.getElementById('attempts-display').innerText = '1';

    // Reset Wizard UI
    goToStep(1);
    renderQuestions();

    // Reset Selectors (remove .selected class)
    document.querySelectorAll('.interactive-options .selected').forEach(el => el.classList.remove('selected'));
    // Set defaults (Exam Type: exam, Subject: Islamic)
    // Actually relying on user to click is better or setting default visually.
    // Let's set default selections if none

    // Reset Classes (if loaded)
    document.querySelectorAll('.class-option').forEach(el => el.classList.remove('selected'));
}

let lobbyInterval = null;
let joinedStudents = [];


function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(content => content.style.display = 'none');
    document.getElementById(`${tabName}-section`).style.display = 'block';
}

function generateQuestions() {
    const loader = document.getElementById('generation-loader');
    loader.style.display = 'block';
    setTimeout(() => {
        loader.style.display = 'none';
        const newQuestions = [
            { id: Date.now(), text: "ما هي عاصمة المملكة العربية السعودية؟", options: ["جدة", "الرياض", "الدمام", "مكة"], correctIndex: 1 },
            { id: Date.now() + 1, text: "يغلي الماء عند درجة حرارة:", options: ["90°C", "100°C", "120°C", "80°C"], correctIndex: 1 },
            { id: Date.now() + 2, text: "ناتج 5 × 6 يساوي:", options: ["30", "25", "35", "20"], correctIndex: 0 }
        ];
        currentQuestions = [...currentQuestions, ...newQuestions];
        renderQuestions();
        alert('تم توليد 3 أسئلة بنجاح بناءً على المحتوى المرفق! 🤖✅');
        switchTab('manual');
        document.querySelectorAll('.tab-btn')[0].click();
    }, 2000);
}

function addRubricRow() {
    const tbody = document.getElementById('rubric-body');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" placeholder="المعيار" class="rubric-input"></td>
        <td><input type="text" placeholder="الوصف" class="rubric-input"></td>
        <td><input type="number" placeholder="10" class="rubric-input small"></td>
        <td><button onclick="this.closest('tr').remove()" style="color:red;background:none;border:none;">🗑️</button></td>
    `;
    tbody.appendChild(row);
}

function toggleQuestionFields() {
    const type = document.getElementById('q-type').value;
    const mcqOpts = document.getElementById('mcq-options');
    const tfOpts = document.getElementById('tf-options');
    const correctWrapper = document.getElementById('correct-opt-wrapper');
    const qText = document.getElementById('q-text');

    mcqOpts.style.display = 'none';
    tfOpts.style.display = 'none';
    correctWrapper.style.display = 'none';

    if (type === 'mcq') {
        mcqOpts.style.display = 'grid';
        correctWrapper.style.display = 'block';
        qText.placeholder = "نص السؤال";
        for (let i = 1; i <= 4; i++) document.getElementById(`opt-${i}`).placeholder = `الخيار رقم ${i}`;
    } else if (type === 'tf') {
        tfOpts.style.display = 'block';
        correctWrapper.style.display = 'block';
    } else if (type === 'match') {
        mcqOpts.style.display = 'grid';
        qText.placeholder = "تعليمات الوصل (مثال: صل الكلمة بمعناها)";
        document.getElementById('opt-1').placeholder = "كلمة 1";
        document.getElementById('opt-2').placeholder = "معنى 1 (المطابق لرقم 1)";
        document.getElementById('opt-3').placeholder = "كلمة 2";
        document.getElementById('opt-4').placeholder = "معنى 2 (المطابق لرقم 2)";
    } else if (type === 'fill') {
        mcqOpts.style.display = 'grid';
        qText.placeholder = "نص السؤال مع كتابة [__] في مكان الفراغ";
        document.getElementById('opt-1').placeholder = "الإجابة الصحيحة للفراغ";
        document.getElementById('opt-2').placeholder = "إجابة محتملة أخرى (اختياري)";
        document.getElementById('opt-3').placeholder = "(اختياري)";
        document.getElementById('opt-4').placeholder = "(اختياري)";
    } else if (type === 'essay') {
        qText.placeholder = "نص السؤال المقالي";
    }
}

function addQuestion() {
    const qText = document.getElementById('q-text').value;
    const qType = document.getElementById('q-type').value;
    const qExpl = document.getElementById('q-explanation').value;
    const saveToBank = document.getElementById('add-to-bank-check').checked;

    let opts = [];
    let correct = document.getElementById('correct-opt').value;

    if (qType === 'mcq' || qType === 'match' || qType === 'fill') {
        opts = [
            document.getElementById('opt-1').value,
            document.getElementById('opt-2').value,
            document.getElementById('opt-3').value,
            document.getElementById('opt-4').value
        ].filter(o => o !== "");
    } else if (qType === 'tf') {
        opts = ['صح', 'خطأ'];
    } else if (qType === 'essay') {
        opts = [];
        correct = null;
    }

    if (!qText || (qType !== 'essay' && opts.length < 2 && qType !== 'tf')) {
        alert('يرجى تعبئة نص السؤال والخيارات المطلوبة');
        return;
    }

    const question = {
        id: Date.now(),
        text: qText,
        type: qType,
        options: opts,
        correctIndex: correct ? parseInt(correct) - 1 : null,
        explanation: qExpl,
        subject: document.getElementById('exam-subject-2') ? document.getElementById('exam-subject-2').value : 'general',
        dateAdded: new Date().toLocaleDateString('ar-SA')
    };

    currentQuestions.push(question);

    if (saveToBank) {
        addToBank('question', question);
        // Small visual feedback for bank export
        const btn = document.querySelector('.add-btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = '✅ تم الحفظ في البنك';
        btn.style.background = '#00b894';
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.background = '';
        }, 1500);
    }

    renderQuestions();
    resetForm();
}

function renderQuestions() {
    const list = document.getElementById('questions-list');
    document.getElementById('q-count').innerText = currentQuestions.length;
    if (currentQuestions.length === 0) {
        list.innerHTML = '<div class="empty-state">لم يتم إضافة أسئلة بعد</div>';
        return;
    }

    const typeNames = {
        'mcq': 'خيار متعدد',
        'tf': 'صح أو خطأ',
        'match': 'صل بخط',
        'fill': 'املأ الفراغ',
        'essay': 'مقالي'
    };

    let html = currentQuestions.map((q, idx) => `
        <div class="question-item" style="border-right: 4px solid #6c5ce7; padding-right: 15px; margin-bottom: 10px; display: flex; align-items: flex-start; background: #fff; padding: 10px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
            <div style="flex:1">
                <div style="display:flex; justify-content:space-between;">
                    <strong>${idx + 1}. ${q.text}</strong>
                    <span style="font-size:0.7rem; background:#eee; padding:2px 8px; border-radius:10px;">${typeNames[q.type] || q.type}</span>
                </div>
                ${q.correctIndex !== null && q.options[q.correctIndex] ? `<span style="font-size:0.85rem; color:#666;">(الإجابة: ${q.options[q.correctIndex]})</span>` : ''}
                ${q.explanation ? `<div style="font-size:0.8rem;color:#00b894;margin-top:4px;">💡 الشرح: ${q.explanation}</div>` : ''}
            </div>
            <div style="display: flex; flex-direction: column; gap: 5px;">
                <button onclick="deleteQuestion(${q.id})" style="background:none;border:none;cursor:pointer;color:red;" title="حذف">🗑️</button>
                <button onclick="addToBank('question', ${JSON.stringify(q).replace(/"/g, '&quot;')})" style="background:none;border:none;cursor:pointer;color:#6c5ce7;" title="تصدير للبنك">🏦</button>
            </div>
        </div>
    `).join('');

    // Add mass action buttons
    html += `
        <div style="margin-top: 20px; display: flex; gap: 10px; padding: 10px; background: #f8f9fa; border-radius: 12px; border: 1px dashed #6c5ce7;">
            <button onclick="exportAllToBank()" class="action-btn small" style="background: #6c5ce7; color: white; flex: 1;">📂 تصدير الكل لبنك الأسئلة</button>
            <button onclick="exportQuestionsToCSV()" class="action-btn small" style="background: #00b894; color: white; flex: 1;">📊 تصدير كملف Excel (CSV)</button>
        </div>
    `;

    list.innerHTML = html;
}

function exportAllToBank() {
    if (currentQuestions.length === 0) return alert('لا توجد أسئلة لتصديرها');

    currentQuestions.forEach(q => {
        addToBank('question', q);
    });

    alert('✅ تم تصدير جميع الأسئلة الحالية إلى بنك الأسئلة بنجاح!');
}

function exportQuestionsToCSV() {
    if (currentQuestions.length === 0) return alert('لا توجد أسئلة لتصديرها');

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "السؤال,النوع,الخيارات,الإجابة الصحيحة,الشرح\n";

    currentQuestions.forEach(q => {
        const optionsStr = q.options.join(" | ");
        const correctStr = q.correctIndex !== null ? q.options[q.correctIndex] : "";
        const row = `"${q.text}","${q.type}","${optionsStr}","${correctStr}","${q.explanation || ""}"`;
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `exam_questions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function deleteQuestion(id) {
    currentQuestions = currentQuestions.filter(q => q.id !== id);
    renderQuestions();
}
function resetForm() {
    document.getElementById('q-text').value = '';
    document.getElementById('q-explanation').value = '';
    document.getElementById('opt-1').value = '';
    document.getElementById('opt-2').value = '';
    document.getElementById('opt-3').value = '';
    document.getElementById('opt-4').value = '';
    document.getElementById('correct-opt').value = '';
    document.getElementById('q-text').focus();
}


// Save Exam
function saveExam() {
    const title = document.getElementById('exam-title').value;
    const subject = document.getElementById('exam-subject-2').value;
    const type = document.getElementById('exam-type').value;

    if (!title) {
        alert('يرجى إضافة عنوان الاختبار');
        return;
    }
    if (currentQuestions.length === 0) {
        alert('يرجى إضافة سؤال واحد على الأقل');
        return;
    }

    // START NEW LOGIC: Step 2 Fields
    const startModeEl = document.querySelector('#builder-step-2 .interactive-options .selected');
    const startMode = startModeEl && startModeEl.innerText.includes('مجدول') ? 'scheduled' : 'now';

    let timeConfig = { mode: startMode };
    if (startMode === 'scheduled') {
        timeConfig.start = document.getElementById('exam-start-date').value;
        timeConfig.end = document.getElementById('exam-end-date').value;
        timeConfig.duration = document.getElementById('exam-duration').value;
    }

    const attempts = document.getElementById('attempts-display').innerText;

    const targetClasses = [];
    document.querySelectorAll('#target-classes-container .class-option.selected').forEach(el => {
        // Parse class ID from unique identifier in onclick
        const match = el.getAttribute('onclick').match(/'(.+)'/);
        if (match) targetClasses.push(match[1]);
    });
    // END NEW LOGIC

    const rubricRows = document.querySelectorAll('#rubric-body tr');
    const rubricData = Array.from(rubricRows).map(row => {
        const inputs = row.querySelectorAll('input');
        return { criteria: inputs[0].value, desc: inputs[1].value, score: inputs[2].value };
    });

    const examCode = generateExamCode();

    const examData = {
        id: Date.now(),
        code: examCode, // Unique 6-digit code
        title: title,
        subject: subject,
        type: type, // 'exam' or 'practice'
        questions: currentQuestions,
        rubric: rubricData,
        date: new Date().toLocaleDateString(),
        // New Props
        settings: {
            timeConfig,
            attempts: parseInt(attempts),
            targetClasses,
            allowReview: true,
            lifelineOneTime: true,
            // Advanced Restrictions
            shuffle: document.getElementById('restrict-shuffle').checked,
            showTimerBar: document.getElementById('restrict-timer-bar').checked,
            tabLock: document.getElementById('restrict-tab-lock').checked,
            showResults: document.getElementById('restrict-show-results').checked,
            showExplanation: document.getElementById('restrict-show-explanation').checked,
            partialMarks: document.getElementById('restrict-partial-marks').checked
        }
    };

    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    exams.push(examData);
    localStorage.setItem('exams', JSON.stringify(exams));

    // Also add full exam to bank
    addToBank('exam', examData);

    // Show Share Modal
    openShareModal(examCode);

    resetForm();
    // No alert here, modal is better
}

function generateExamCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function openShareModal(code) {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('share-modal').classList.add('active');
    document.getElementById('share-exam-code').innerText = code;

    // Reset Lobby
    joinedStudents = [];
    updateLobbyUI();

    // Reset Status
    const statusBar = document.getElementById('exam-status-bar');
    if (statusBar) {
        statusBar.className = 'status-indicator status-active';
        document.getElementById('status-text').innerText = "في انتظار انضمام أول طالب...";
    }

    const launchBtn = document.getElementById('launch-session-btn');
    if (launchBtn) {
        launchBtn.style.display = 'none';
        launchBtn.innerHTML = "🚀 البدء رسمياً لكافة الطلاب";
        launchBtn.disabled = false;
        launchBtn.style.background = "var(--secondary-gradient)";
        launchBtn.onclick = () => launchExam(code, launchBtn);
    }

    // Hide QR by default
    const qrContainer = document.getElementById('qrcode-container');
    if (qrContainer) qrContainer.style.display = 'none';

    // Simulate real-time student joining
    if (lobbyInterval) clearInterval(lobbyInterval);
    lobbyInterval = setInterval(() => {
        if (joinedStudents.length < 15) {
            simulateStudentJoin();
        } else {
            clearInterval(lobbyInterval);
        }
    }, 4000);
}

function simulateStudentJoin() {
    const names = ["أحمد محمد", "سارة خالد", "فهد سليمان", "ريم علي", "عبدالله عمر", "نورة منصور", "ياسر حسن", "ليان إبراهيم", "مريم يوسف", "خالد وليد"];
    const randomName = names[Math.floor(Math.random() * names.length)] + " " + (Math.floor(Math.random() * 90) + 10);

    if (joinedStudents.includes(randomName)) return;

    joinedStudents.push(randomName);
    updateLobbyUI();

    // Show Start Indicator if first student
    if (joinedStudents.length === 1) {
        const statusBar = document.getElementById('exam-status-bar');
        if (statusBar) {
            statusBar.style.background = "#e8f5e9";
            statusBar.style.color = "#2e7d32";
            statusBar.style.borderColor = "#c8e6c9";
            document.getElementById('status-text').innerHTML = "✨ <b>انضم أول طالب!</b> يمكن الآن بدء الاختبار.";
        }
        const launchBtn = document.getElementById('launch-session-btn');
        if (launchBtn) launchBtn.style.display = 'block';
    }
}

function updateLobbyUI() {
    const list = document.getElementById('lobby-students-list');
    const count = document.getElementById('lobby-count');
    if (!list || !count) return;

    count.innerText = joinedStudents.length;

    if (joinedStudents.length === 0) {
        list.innerHTML = `
            <div style="text-align: center; color: #ccc; margin-top: 50px;">
                <div style="font-size: 3rem;">🛰️</div>
                <p>القاعة بانتظار الطلاب...</p>
            </div>`;
        return;
    }

    list.innerHTML = joinedStudents.map(name => `
        <div class="student-join-badge">
            👤 ${name} انضم للقاعة
        </div>
    `).reverse().join('');
}

function launchExam(code, btn) {
    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    const exIdx = exams.findIndex(e => e.code == code);
    if (exIdx > -1) {
        exams[exIdx].isLaunched = true;
        localStorage.setItem('exams', JSON.stringify(exams));

        btn.innerHTML = "✅ الاختبار نشط حالياً";
        btn.style.background = "#00b894";
        btn.disabled = true;

        // Update Status Bar
        const statusBar = document.getElementById('exam-status-bar');
        if (statusBar) {
            statusBar.style.background = "#e1f5fe";
            statusBar.style.color = "#0288d1";
            document.getElementById('status-text').innerHTML = "🚀 <b>الاختبار بدأ!</b> الطلاب يؤدون الاختبار الآن.";
        }

        if (lobbyInterval) clearInterval(lobbyInterval);

        alert('🚀 تم فتح قاعة الاختبار رسمياً! يمكن للطلاب البدء الآن.');
    }
}

function copyExamLink() {
    const code = document.getElementById('share-exam-code').innerText;
    const dummyUrl = window.location.href.replace('index.html', 'student.html') + '?code=' + code;
    navigator.clipboard.writeText(dummyUrl).then(() => {
        alert('🔗 تم نسخ رابط الاختبار بنجاح!');
    });
}

function generateQRCode() {
    const code = document.getElementById('share-exam-code').innerText;
    const container = document.getElementById('qrcode-container');
    const placeholder = document.getElementById('qrcode-placeholder');

    container.style.display = 'block';
    // Using a public QR generator API for visual effect
    placeholder.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${code}" style="width:100%; height:100%; border-radius:10px;">`;
}

/* --- Question Bank Logic --- */

function addToBank(type, data) {
    const bank = JSON.parse(localStorage.getItem('question_bank') || '{"questions":[], "exams":[]}');
    if (type === 'question') {
        // Prevent near duplicates
        if (!bank.questions.find(q => q.text === data.text)) {
            bank.questions.push(data);
        }
    } else {
        bank.exams.push(data);
    }
    localStorage.setItem('question_bank', JSON.stringify(bank));
}

function openQuestionBank() {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('qbank-modal').classList.add('active');
    history.pushState({ modalOpen: true }, "");
    renderBank();
}

function renderBank() {
    const bank = JSON.parse(localStorage.getItem('question_bank') || '{"questions":[], "exams":[]}');
    const filterSub = document.getElementById('bank-filter-subject').value;
    const filterType = document.getElementById('bank-filter-type').value;
    const search = document.getElementById('bank-search').value.toLowerCase();

    const typeNames = {
        'mcq': 'خيار متعدد',
        'tf': 'صح أو خطأ',
        'match': 'صل بخط',
        'fill': 'املأ الفراغ',
        'essay': 'مقالي'
    };

    // 1. Render Questions
    const qList = document.getElementById('bank-questions-list');
    const filteredQs = bank.questions.filter(q => {
        const matchSub = filterSub === 'all' || q.subject === filterSub;
        const matchType = filterType === 'all' || q.type === filterType;
        const matchSearch = q.text.toLowerCase().includes(search);
        return matchSub && matchType && matchSearch;
    });

    qList.innerHTML = filteredQs.map(q => `
        <div class="bank-item" style="background:white; padding:12px; border-radius:12px; margin-bottom:12px; border-right:5px solid #6c5ce7; position:relative; box-shadow:0 2px 8px rgba(0,0,0,0.05);">
            <div style="font-size:0.95rem; font-weight:700; color:#2d3436;">${q.text}</div>
            <div style="display:flex; gap:8px; margin-top:8px;">
                <span style="font-size:0.7rem; background:#f0f0ff; color:#6c5ce7; padding:2px 8px; border-radius:6px; font-weight:bold;">${typeNames[q.type] || 'خيار متعدد'}</span>
                <span style="font-size:0.7rem; background:#f9f9f9; color:#888; padding:2px 8px; border-radius:6px;">المادة: ${q.subject || 'عام'}</span>
            </div>
            <div style="margin-top:10px; display:flex; gap:8px; border-top:1px solid #f1f2f6; padding-top:10px;">
                <button onclick="importToBuilder('question', ${q.id})" class="action-btn small" style="background:#6c5ce7; color:white; font-size:0.75rem; flex:1;">➕ استيراد للمسودة</button>
                <button onclick="deleteFromBank('question', ${q.id})" class="action-btn small" style="background:#ffe0e0; color:#e74c3c; font-size:0.75rem; border-radius:50%; width:30px; padding:0; height:30px; display:flex; align-items:center; justify-content:center;">🗑️</button>
            </div>
        </div>
    `).join('') || '<p style="text-align:center; color:#ccc; font-size:0.8rem; padding:20px;">لا توجد أسئلة تطابق البحث</p>';

    // 2. Render Exams
    const eList = document.getElementById('bank-exams-list');
    const filteredExams = bank.exams.filter(e => {
        const matchSub = filterSub === 'all' || e.subject === filterSub;
        const matchSearch = e.title.toLowerCase().includes(search);
        // Types in exams might be mixed, so we mostly filter by title/subject
        return matchSub && matchSearch;
    });

    eList.innerHTML = filteredExams.map(e => `
        <div class="bank-item" style="background:white; padding:12px; border-radius:12px; margin-bottom:12px; border-right:5px solid #00b894; box-shadow:0 2px 8px rgba(0,0,0,0.05);">
            <div style="font-size:0.95rem; font-weight:700; color:#2d3436;">${e.title}</div>
            <div style="display:flex; gap:8px; margin-top:8px;">
                <span style="font-size:0.7rem; background:#e0ffe0; color:#00b894; padding:2px 8px; border-radius:6px; font-weight:bold;">${e.questions.length} سؤال</span>
                <span style="font-size:0.7rem; background:#f9f9f9; color:#888; padding:2px 8px; border-radius:6px;">${e.subject || 'عام'}</span>
            </div>
            <div style="margin-top:10px; display:flex; gap:8px; border-top:1px solid #f1f2f6; padding-top:10px;">
                <button onclick="importToBuilder('exam', ${e.id})" class="action-btn small" style="background:#00b894; color:white; font-size:0.75rem; flex:1;">➕ استيراد الكل</button>
                <button onclick="deleteFromBank('exam', ${e.id})" class="action-btn small" style="background:#ffe0e0; color:#e74c3c; font-size:0.75rem; border-radius:50%; width:30px; padding:0; height:30px; display:flex; align-items:center; justify-content:center;">🗑️</button>
            </div>
        </div>
    `).join('') || '<p style="text-align:center; color:#ccc; font-size:0.8rem; padding:20px;">لا توجد نماذج تطابق البحث</p>';
}

function downloadBankAsCSV() {
    const bank = JSON.parse(localStorage.getItem('question_bank') || '{"questions":[], "exams":[]}');
    if (bank.questions.length === 0) return alert('البنك فارغ حالياً');

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "السؤال,المادة,النوع,الخيارات,الإجابة الصحيحة,الشرح\n";

    bank.questions.forEach(q => {
        const optionsStr = q.options.join(" | ");
        const correctStr = q.correctIndex !== null ? q.options[q.correctIndex] : "";
        const row = `"${q.text}","${q.subject || "عام"}","${q.type}","${optionsStr}","${correctStr}","${q.explanation || ""}"`;
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "question_bank_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function deleteFromBank(type, id) {
    if (!confirm('هل أنت متأكد من حذف هذا العنصر من البنك؟')) return;
    const bank = JSON.parse(localStorage.getItem('question_bank') || '{"questions":[], "exams":[]}');
    if (type === 'question') {
        bank.questions = bank.questions.filter(q => q.id !== id);
    } else {
        bank.exams = bank.exams.filter(e => e.id !== id);
    }
    localStorage.setItem('question_bank', JSON.stringify(bank));
    renderBank();
}

function openBankImportModal() {
    openQuestionBank();
    alert('💡 اختر السؤال أو النموذج الذي تريد استيراده للاختبار الحالي.');
}

function importToBuilder(type, id) {
    const bank = JSON.parse(localStorage.getItem('question_bank') || '{"questions":[], "exams":[]}');
    if (type === 'question') {
        const q = bank.questions.find(item => item.id == id);
        if (q) {
            currentQuestions.push({ ...q, id: Date.now() });
            alert('✅ تمت إضافة السؤال للمعاينة!');
        }
    } else {
        const e = bank.exams.find(item => item.id == id);
        if (e) {
            e.questions.forEach(q => currentQuestions.push({ ...q, id: Date.now() + Math.random() }));
            alert(`✅ تم استيراد ${e.questions.length} سؤال بنجاح!`);
        }
    }
    renderQuestions();
    closeModal();
}

function exportExamToBank(examId) {
    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    const exam = exams.find(e => e.id == examId);

    if (exam) {
        addToBank('exam', exam);

        // Also add each question individually if not duplicate
        exam.questions.forEach(q => {
            addToBank('question', { ...q, subject: exam.subject });
        });

        alert(`✅ تم تصدير اختبار "${exam.title}" وجميع أسئلته إلى بنك الأسئلة بنجاح!`);
    }
}

function exportDraftToBank() {
    if (currentQuestions.length === 0) {
        alert('المسودة فارغة!');
        return;
    }

    const subject = document.getElementById('exam-subject-2') ? document.getElementById('exam-subject-2').value : 'general';
    currentQuestions.forEach(q => {
        addToBank('question', { ...q, subject: subject });
    });

    alert(`✅ تم تصدير ${currentQuestions.length} سؤال إلى بنك الأسئلة!`);
}


// Results & Analysis Logic
let currentResults = [];

function openResults() {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('results-modal').classList.add('active');
    history.pushState({ modalOpen: true }, "");

    // Load Real Results
    currentResults = JSON.parse(localStorage.getItem('exam_results') || '[]');
    renderStudentList();
    updateStats();
}

function updateStats() {
    if (currentResults.length === 0) {
        const statsContainer = document.querySelector('.stats-overview');
        if (statsContainer) {
            statsContainer.children[0].querySelector('.stat-value').innerText = '-';
            statsContainer.children[1].querySelector('.stat-value').innerText = '-';
            statsContainer.children[2].querySelector('.stat-value').innerText = '-';
            statsContainer.children[3].querySelector('.stat-value').innerText = '0';
        }
        return;
    }

    const scores = currentResults.map(r => r.score);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const max = Math.max(...scores);
    const min = Math.min(...scores);

    const statsContainer = document.querySelector('.stats-overview');
    if (statsContainer) {
        statsContainer.children[0].querySelector('.stat-value').innerText = avg + '%';
        statsContainer.children[1].querySelector('.stat-value').innerText = max + '%';
        statsContainer.children[2].querySelector('.stat-value').innerText = min + '%';
        statsContainer.children[3].querySelector('.stat-value').innerText = currentResults.length;
    }
}

function renderStudentList() {
    const list = document.getElementById('students-list');

    if (currentResults.length === 0) {
        list.innerHTML = '<li style="padding:20px;text-align:center;color:#999">لا تتوفر نتائج طلاب بعد</li>';
        return;
    }

    list.innerHTML = currentResults.map(s => `
        <li class="student-item" onclick="viewStudentResult(${s.id})" style="${s.isAiSuspected ? 'border-right: 4px solid red; background:#fff5f5;' : ''}">
            <div>
                <strong>${s.studentName}</strong>
                ${s.isAiSuspected ? '<span style="color:red;font-size:0.8rem;font-weight:bold;">⚠️ اشتباه AI</span>' : ''}
                <span style="font-size:0.8rem;color:#777">${s.examTitle}</span>
            </div>
            <span class="badage ${s.score >= 90 ? 'high' : s.score >= 70 ? 'med' : 'low'}">${s.score}%</span>
        </li>
    `).join('');
}

function viewStudentResult(id) {
    const result = currentResults.find(s => s.id === id);
    const detailPanel = document.getElementById('student-detail');

    if (!result) return;

    detailPanel.innerHTML = `
        <div class="result-header">
            <h3>📝 إجابات الطالب: ${result.studentName} <small>(${result.examTitle})</small></h3>
            <span class="score-display">${result.score}%</span>
        </div>
        
        <div class="answers-review">
            ${generateAnswerReview(result)}
        </div>

        <div class="rubric-eval">
            <h4>📊 التقييم حسب المعايير (Rubric)</h4>
            <p style="color:#777;font-style:italic">يتم عرض التقييم التلقائي حالياً...</p>
        </div>

        <div class="feedback-section">
            <h4>💬 الملاحظات والتواصل</h4>
            <textarea id="feedback-text" placeholder="اكتب ملاحظات للطالب هنا..."></textarea>
            <div class="feedback-actions">
                <button class="action-btn small" onclick="sendFeedback('${result.studentName}')">📤 إرسال للطالب</button>
                <button class="action-btn small secondary-btn" onclick="notifyGuardian('${result.studentName}')">👨‍👩‍👧‍👦 نسخة لولي الأمر</button>
            </div>
        </div>
    `;
}

function generateAnswerReview(result) {
    const exams = JSON.parse(localStorage.getItem('exams') || '[]');
    const exam = exams.find(e => e.id === result.examId) || exams.find(e => e.title === result.examTitle);

    if (!exam) {
        return '<p>تعذر العثور على أصل الاختبار لعرض الأسئلة.</p>';
    }

    return exam.questions.map((q, i) => {
        const userAnsIdx = result.answers[i];
        const isCorrect = userAnsIdx === q.correctIndex;
        const userAnsText = q.options[userAnsIdx];

        return `
        <div class="review-item ${isCorrect ? 'correct' : 'wrong'}">
            <strong>س${i + 1}: ${q.text}</strong>
            <p>إجابة الطالب: ${userAnsText} ${isCorrect ? '✅' : '❌'}</p>
            ${!isCorrect ? `<p style="font-size:0.9rem;color:#00b894">الإجابة الصحيحة: ${q.options[q.correctIndex]}</p>` : ''}
        </div>
        `;
    }).join('');
}

function sendFeedback(name) {
    const text = document.getElementById('feedback-text').value;
    if (!text) {
        alert('يرجى كتابة ملاحظة أولاً');
        return;
    }
    alert(`تم إرسال الملاحظات بنجاح إلى الطالب: ${name}\nنص الرسالة: ${text}`);
}

function notifyGuardian(name) {
    alert(`تم إرسال نسخة من الدرجات والملاحظات إلى ولي أمر الطالب: ${name} بنجاح via SMS/Email 📨`);
}

// Updated Export Logic
function exportGrades() {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('export-modal').classList.add('active');
}

function executeExport(format) {
    const type = document.getElementById('export-data-type').value;
    let data = [];
    let filename = 'data';
    let title = 'تقرير البيانات';

    if (type === 'exam_results') {
        data = JSON.parse(localStorage.getItem('exam_results') || '[]');
        filename = 'Exam_Results';
        title = 'نتائج الاختبارات';
    } else if (type === 'assignments') {
        const assigns = JSON.parse(localStorage.getItem('assignments') || '[]');
        data = assigns.map(a => ({
            'العنوان': a.title,
            'المادة': a.subject,
            'تاريخ التسليم': a.date,
            'الوصف': a.desc
        }));
        filename = 'Assignments_List';
        title = 'قائمة الواجبات';
    } else if (type === 'students') {
        const classes = JSON.parse(localStorage.getItem('classes') || '[]');
        classes.forEach(c => {
            c.students.forEach(s => data.push({
                'الاسم': s.name,
                'البريد': s.email,
                'الشعبة': c.name
            }));
        });
        filename = 'Students_List';
        title = 'قائمة الطلاب والشعب';
    }

    if (data.length === 0) return alert('لا توجد بيانات لتصديرها');

    if (format === 'excel') {
        if (typeof XLSX !== 'undefined') {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, title);
            XLSX.writeFile(wb, `${filename}.xlsx`);
            alert('تم تصدير ملف Excel بنجاح! ✅');
        } else {
            alert('خطأ: مكتبة Excel غير محملة.');
        }
    } else {
        // PDF Simulation via Print
        const printWindow = window.open('', '', 'width=900,height=600');
        printWindow.document.write(`<html dir="rtl"><head><title>${title}</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; }
            h1 { color: #2c3e50; text-align: center; border-bottom: 2px solid #eee; padding-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: right; }
            th { background-color: #f8f9fa; color: #333; font-weight: bold; }
            tr:nth-child(even) { background-color: #f9f9f9; }
        </style>
        </head><body>`);
        printWindow.document.write(`<h1>${title} - ${new Date().toLocaleDateString()}</h1>`);
        printWindow.document.write(`<table><thead><tr>${Object.keys(data[0]).map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>`);
        data.forEach(row => {
            printWindow.document.write(`<tr>${Object.values(row).map(c => `<td>${c}</td>`).join('')}</tr>`);
        });
        printWindow.document.write(`</tbody></table></body></html>`);
        printWindow.document.close();

        // Wait for content to load then print
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
        }, 500);
    }
    closeModal();
}

// Universal Material Upload Logic
function triggerUpload(type) {
    // Identify current subject based on open modal
    let subject = 'general';
    const buildingModal = document.querySelector('.modal.active');

    if (buildingModal) {
        if (buildingModal.id === 'generic-modal') {
            subject = buildingModal.dataset.subject;
        } else if (buildingModal.id === 'math-modal') {
            subject = 'math';
        } else if (buildingModal.id === 'science-folders-modal') {
            subject = 'science';
        } else if (buildingModal.id === 'engineering-folders-modal') {
            subject = 'engineering';
        }
    }

    let input;
    let label = '';

    switch (type) {
        case 'video': label = 'رابط الفيديو أو اسم الملف'; break;
        case 'file': label = 'اسم الملف (PDF/Doc)'; break;
        case 'audio': label = 'ملف الصوت'; break;
        case 'link': label = 'الرابط (URL)'; break;
    }

    if (type === 'link') {
        input = prompt(`أدخل الرابط للمادة (${subject}):`, "https://");
    } else {
        // Simulation since we don't have backend upload
        input = prompt(`أدخل عنوان/اسم ${label} لرفعه في (${subject}):`);
    }

    if (input) {
        // Define resource object
        const newResource = {
            id: Date.now(),
            type: type,
            title: input,
            val: input, // In real app, this would be file path
            date: new Date().toLocaleDateString(),
            subject: subject
        };

        const resources = JSON.parse(localStorage.getItem('resources') || '{}');
        if (!resources[subject]) resources[subject] = [];

        resources[subject].push(newResource);
        localStorage.setItem('resources', JSON.stringify(resources));

        alert(`تم إضافة ${type === 'link' ? 'الرابط' : 'المادة'} بنجاح! 📂`);

        // Refresh view if applicable (To be implemented if we had a resources list view in modal)
    }
}

function verifyAccess() {
    const codeInput = document.getElementById('access-code');
    const code = codeInput.value.trim();

    if (code === 'admin') {
        grantAccess('supervisor');
    } else if (code.length > 0) {
        grantAccess('student');
    } else {
        alert('الرجاء إدخال رمز صحيح');
    }
}

function grantAccess(role) {
    const overlay = document.getElementById('login-overlay');
    overlay.classList.add('hidden');

    if (role === 'student') {
        document.body.classList.add('student-view');
        setTimeout(() => overlay.style.display = 'none', 300);
    } else {
        document.body.classList.remove('student-view');
        setTimeout(() => overlay.style.display = 'none', 300);
    }
}

function checkUrlAccess() {
    const urlParams = new URLSearchParams(window.location.search);
    const role = urlParams.get('role');
    const code = urlParams.get('code');
    // Logic for role-based initial state can go here
}

// --- Wizard & Settings Logic ---

function goToStep(step) {
    if (step === 2) {
        // Validate Step 1
        const title = document.getElementById('exam-title').value;
        const subjectName = document.getElementById('exam-subject-2').value;
        if (!title) return alert('يرجى كتابة عنوان الاختبار');
        if (!subjectName) return alert('يرجى اختيار المادة');

        loadTargetClasses(); // Load classes when going to step 2
    }

    document.getElementById('builder-step-1').style.display = step === 1 ? 'block' : 'none';
    document.getElementById('builder-step-2').style.display = step === 2 ? 'block' : 'none';
}

function loadTargetClasses() {
    const container = document.getElementById('target-classes-container');
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');

    if (classes.length === 0) {
        container.innerHTML = '<div style="color:#666; padding:10px;">لا توجد شعب مضافة. <a href="#" onclick="openClassModal()" style="color:var(--primary-color);">أضف شعبة</a></div>';
        return;
    }

    container.innerHTML = classes.map(c => `
        <div class="option-card class-option" onclick="toggleClassSelection(this, '${c.id}')" style="min-width:120px;">
            <span class="option-icon">🏫</span>
            <span class="option-label">${c.name}</span>
            <span style="font-size:0.8rem; color:#888;">${c.students ? c.students.length : 0} طالب</span>
        </div>
    `).join('');
}

function toggleClassSelection(el, id) {
    el.classList.toggle('selected');
}

function toggleTiming(mode, el) {
    // UI Update
    const siblings = el.parentElement.children;
    for (let s of siblings) s.classList.remove('selected');
    el.classList.add('selected');

    // Logic
    const inputs = document.getElementById('scheduled-inputs');
    if (mode === 'scheduled') {
        inputs.style.display = 'block';
    } else {
        inputs.style.display = 'none';
    }
    el.parentElement.dataset.mode = mode; // Store mode
}

function adjustAttempts(delta) {
    const display = document.getElementById('attempts-display');
    let val = parseInt(display.innerText);
    val += delta;
    if (val < 1) val = 1;
    if (val > 10) val = 10; // Cap at 10
    display.innerText = val;
}


function generateStudentLink() {
    const mockCode = Math.floor(1000 + Math.random() * 9000);
    const url = new URL(window.location.href);
    url.searchParams.set('role', 'student');
    url.searchParams.set('code', mockCode);

    navigator.clipboard.writeText(url.toString()).then(() => {
        alert(`تم نسخ رابط دخول الطالب:\n${url.toString()}\n\nالرمز: ${mockCode}`);
    }).catch(err => {
        prompt("انسخ الرابط التالي:", url.toString());
    });
}

// --- New Features Logic ---

// 1. Assignments System
function openAssignmentsModal(subject) {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('assignments-modal').classList.add('active');
    document.getElementById('assignments-modal').dataset.subject = subject;
    history.pushState({ modalOpen: true }, "");

    // Populate Class Target
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const select = document.getElementById('assign-class-target');
    if (select) {
        let html = '<option value="all">كل الشعب الدراسية</option>';
        classes.forEach(c => {
            html += `<option value="${c.id}">${c.name}</option>`;
        });
        select.innerHTML = html;
    }

    renderAssignments(subject);
}

// Interactive Options Logic for Exam Builder (Global Helper)
function selectOption(element, selectId, value) {
    // 1. Remove selected class from siblings
    const siblings = element.parentElement.children;
    for (let i = 0; i < siblings.length; i++) {
        siblings[i].classList.remove('selected');
    }

    // 2. Add selected to clicked
    element.classList.add('selected');

    // 3. Update hidden select value
    const select = document.getElementById(selectId);
    if (select) {
        select.value = value;
        // Trigger generic change event if needed by other listeners
        const event = new Event('change');
        select.dispatchEvent(event);
    }
}

function saveAssignment() {
    const title = document.getElementById('assign-title').value;
    const desc = document.getElementById('assign-desc').value;
    const targetClass = document.getElementById('assign-class-target').value;
    const subject = document.getElementById('assignments-modal').dataset.subject;

    if (!title) return alert('يرجى كتابة عنوان الواجب');

    const assigns = JSON.parse(localStorage.getItem('assignments') || '[]');
    assigns.push({
        id: Date.now(),
        title,
        desc,
        targetClass,
        subject,
        date: new Date().toLocaleDateString('ar-SA')
    });
    localStorage.setItem('assignments', JSON.stringify(assigns));

    alert('تم نشر الواجب بنجاح! 📝');
    renderAssignments(subject);

    // reset
    document.getElementById('assign-title').value = '';
    document.getElementById('assign-desc').value = '';
}

function renderAssignments(subject) {
    const assigns = JSON.parse(localStorage.getItem('assignments') || '[]');
    const list = document.getElementById('assignments-list');
    if (!list) return;

    const filtered = subject === 'general' ? assigns : assigns.filter(a => a.subject === subject);

    if (filtered.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding:30px; color:#999; border:2px dashed #eee; border-radius:15px;">🔍 لا توجد واجبات مضافة لهذا القسم حالياً.</div>';
        return;
    }

    list.innerHTML = filtered.map(a => `
        <li style="padding:15px; border:1px solid #eee; border-radius:12px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; background:white;">
            <div>
                <strong style="display:block; font-size:1.1rem; color:var(--text-main);">${a.title}</strong>
                <p style="font-size:0.9rem; color:var(--text-light); margin:5px 0;">${a.desc || 'لا توجد تعليمات إضافية'}</p>
                <div style="display:flex; gap:10px; font-size:0.8rem;">
                    <span style="color:#e17055; font-weight:bold;">🗓️ ${a.date || 'غير محدد'}</span>
                    <span style="color:#0984e3">🏷️ الشعبة: ${getClassFriendlyName(a.targetClass)}</span>
                </div>
            </div>
            <button class="action-btn share-btn" onclick="exportAssignmentReport(${a.id})" style="width:auto; padding:8px 15px; font-size:0.8rem; background:#6c5ce7; color:white;">📥 تقرير التسليم</button>
        </li>
    `).join('');
}

function getClassFriendlyName(id) {
    if (id === 'all') return 'الجميع';
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const cls = classes.find(c => c.id == id);
    return cls ? cls.name : 'غير معروف';
}

function exportAssignmentReport(assignmentId) {
    const assigns = JSON.parse(localStorage.getItem('assignments') || '[]');
    const task = assigns.find(a => a.id == assignmentId);
    if (!task) return;

    const submissions = JSON.parse(localStorage.getItem('assignment_submissions') || '[]');

    let csvContent = "\ufeff";
    csvContent += "الواجب,اسم الطالب,البريد الإلكتروني,الحالة,تاريخ التسليم\n";

    // If targeting a specific class, we should cross-reference with that class's students
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    let targetStudents = [];

    if (task.targetClass === 'all') {
        classes.forEach(c => targetStudents = targetStudents.concat(c.students));
    } else {
        const cls = classes.find(c => c.id == task.targetClass);
        if (cls) targetStudents = cls.students;
    }

    targetStudents.forEach(student => {
        const sub = submissions.find(s => s.assignmentId == assignmentId && s.studentName === student.name);
        const status = sub ? '✅ تم' : '❌ لم يتم';
        const date = sub ? sub.date : '-';
        csvContent += `${task.title},${student.name},${student.email},${status},${date}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.style.visibility = 'hidden';
    link.setAttribute("href", url);
    link.setAttribute("download", `تقرير_واجب_${task.title}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


// 2. Competition System
function openCompetitionModal() {
    openCompetitionSetup();
}

function startCompetition() {
    const conf = {
        mode: document.querySelector('input[name="comp-mode"]:checked').value,
        lifelines: {
            delete1: document.getElementById('life-50').checked,
            delete2: document.getElementById('life-2').checked,
            friend: document.getElementById('life-friend').checked,
            time: document.getElementById('life-time').checked
        },
        examId: document.getElementById('comp-exam-select').value
    };

    if (!conf.examId) return alert('يرجى اختيار الأسئلة أولاً');

    localStorage.setItem('active_competition', JSON.stringify(conf));
    alert('تم إطلاق المسابقة! 🚀\nيمكن للطلاب الآن الانضمام عبر وضع "المسابقات".');
    closeModal();
}

// 3. Class Management & Media Permissions
let selectedClassId = null;

function openClassModal() {
    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('class-modal').classList.add('active');
    history.pushState({ modalOpen: true }, "");
    renderClassesList();

    // Set permission checkbox state
    const perm = localStorage.getItem('media_permission') === 'true';
    document.getElementById('global-media-permission').checked = perm;
}

function toggleMediaPermission() {
    const isChecked = document.getElementById('global-media-permission').checked;
    localStorage.setItem('media_permission', isChecked);
    alert(isChecked ? '✅ تم تفعيل أذونات الكاميرا والمايكروفون للطلاب' : '🔒 تم تعطيل أذونات الوسائط');
}

function addClass() {
    const name = document.getElementById('new-class-name').value;
    if (!name) return;

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    classes.push({ id: Date.now(), name, students: [] });
    localStorage.setItem('classes', JSON.stringify(classes));

    document.getElementById('new-class-name').value = '';
    renderClassesList();
}

function importClassesFromCSV(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const text = e.target.result;
        const lines = text.split('\n');
        const classes = JSON.parse(localStorage.getItem('classes') || '[]');

        let count = 0;
        lines.forEach((line, index) => {
            const name = line.trim();
            if (name && !classes.find(c => c.name === name)) {
                classes.push({ id: Date.now() + index, name, students: [] });
                count++;
            }
        });

        localStorage.setItem('classes', JSON.stringify(classes));
        renderClassesList();
        alert(`✅ تم استيراد ${count} شعبة بنجاح!`);
        input.value = ''; // Reset
    };
    reader.readAsText(file);
}


function renderClassesList() {
    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const list = document.getElementById('classes-list-ul');
    list.innerHTML = classes.map(c => `
        <li onclick="selectClass(${c.id})" style="padding:10px; background:white; margin-bottom:5px; border-radius:8px; cursor:pointer; ${c.id === selectedClassId ? 'border:2px solid var(--accent-color)' : ''}">
            <strong>${c.name}</strong>
            <span style="font-size:0.8rem; color:#888">(${c.students.length} طالب)</span>
        </li>
    `).join('');
}

function selectClass(id) {
    selectedClassId = id;
    renderClassesList(); // Update UI highlight
    document.getElementById('selected-class-view').style.display = 'block';
    document.getElementById('no-class-selected').style.display = 'none';

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const cls = classes.find(c => c.id === id);
    document.getElementById('current-class-title').innerText = cls.name;

    renderStudentsTable(cls);
}

function addStudentToClass() {
    if (!selectedClassId) return;

    const name = document.getElementById('std-name').value;
    const email = document.getElementById('std-email').value;
    const img = document.getElementById('std-img').value || 'https://via.placeholder.com/40';

    if (!name || !email) return alert('الاسم والبريد مطلوبان');

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const clsIndex = classes.findIndex(c => c.id === selectedClassId);

    if (clsIndex > -1) {
        classes[clsIndex].students.push({ id: Date.now(), name, email, img });
        localStorage.setItem('classes', JSON.stringify(classes));

        // Clear inputs
        document.getElementById('std-name').value = '';
        document.getElementById('std-email').value = '';
        document.getElementById('std-img').value = '';

        renderStudentsTable(classes[clsIndex]);
    }
}

function renderStudentsTable(cls) {
    const tbody = document.getElementById('class-students-body');
    if (cls.students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px;">لا يوجد طلاب في هذه الشعبة</td></tr>';
        return;
    }

    tbody.innerHTML = cls.students.map(s => `
        <tr style="border-bottom:1px solid #eee;">
            <td style="padding:5px;"><img src="${s.img}" style="width:30px; height:30px; border-radius:50%; object-fit:cover;"></td>
            <td>${s.name}</td>
            <td>${s.email}</td>
            <td><button onclick="removeStudent(${s.id})" style="color:red; background:none; border:none; cursor:pointer;">❌</button></td>
        </tr>
    `).join('');
}

function removeStudent(studentId) {
    if (!selectedClassId) return;
    if (!confirm('حذف الطالب؟')) return;

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const clsIndex = classes.findIndex(c => c.id === selectedClassId);

    if (clsIndex > -1) {
        classes[clsIndex].students = classes[clsIndex].students.filter(s => s.id !== studentId);
        localStorage.setItem('classes', JSON.stringify(classes));
        renderStudentsTable(classes[clsIndex]);
        renderClassesList();
    }
}

/* --- Students Management Extras --- */

function switchStudentTab(tab, btn) {
    // UI Update
    document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active');
        b.style.color = '#666';
        b.style.borderBottom = 'none';
    });
    btn.classList.add('active');
    btn.style.color = 'var(--accent-color)';
    btn.style.borderBottom = '2px solid var(--accent-color)';

    // Content Display
    document.querySelectorAll('.student-tab-content').forEach(c => c.style.display = 'none');
    document.getElementById(`tab-${tab}`).style.display = 'block';
}

function importStudentsFromCSV() {
    if (!selectedClassId) return alert('يرجى اختيار شعبة أولاً');

    const fileInput = document.getElementById('excel-file-input');
    const file = fileInput.files[0];
    if (!file) return alert('يرجى اختيار ملف CSV أولاً');

    const reader = new FileReader();
    reader.onload = function (e) {
        const text = e.target.result;
        const lines = text.split('\n');

        const classes = JSON.parse(localStorage.getItem('classes') || '[]');
        const clsIndex = classes.findIndex(c => c.id === selectedClassId);

        if (clsIndex === -1) return;

        let addedCount = 0;
        lines.forEach((line, index) => {
            if (index === 0 && line.includes('الاسم')) return; // Skip header
            const parts = line.split(',');
            if (parts.length >= 2) {
                const name = parts[0].trim();
                const email = parts[1].trim();
                if (name && email) {
                    classes[clsIndex].students.push({
                        id: Date.now() + index,
                        name,
                        email,
                        img: 'https://via.placeholder.com/40' // Default image
                    });
                    addedCount++;
                }
            }
        });

        localStorage.setItem('classes', JSON.stringify(classes));
        renderStudentsTable(classes[clsIndex]);
        renderClassesList();

        alert(`✅ تم استيراد ${addedCount} طالب بنجاح!`);
        fileInput.value = ''; // Reset
    };
    reader.readAsText(file);
}

function exportClassResults() {
    if (!selectedClassId) return alert('يرجى اختيار شعبة أولاً');

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls || !cls.students || cls.students.length === 0) return alert('لا يوجد طلاب في هذه الشعبة');

    const allResults = JSON.parse(localStorage.getItem('exam_results') || '[]');

    // Create CSV Header
    let csvContent = "\ufeff"; // BOM for Excel Arabic Support
    csvContent += "اسم الطالب,البريد الإلكتروني,الاختبار,الدرجة,AI Suspected\n";

    let matchCount = 0;
    cls.students.forEach(student => {
        // Find all results for this student by name (in a real system, use ID)
        const studentResults = allResults.filter(r => r.studentName === student.name);

        studentResults.forEach(res => {
            csvContent += `${student.name},${student.email},${res.examTitle},${res.score}%,${res.isAiSuspected ? 'نعم' : 'لا'}\n`;
            matchCount++;
        });

        // If no results, show empty entry
        if (studentResults.length === 0) {
            csvContent += `${student.name},${student.email},لا توجد نتائج,-,-\n`;
        }
    });

    if (matchCount === 0 && !confirm('لا توجد نتائج مسجلة لهؤلاء الطلاب. هل تريد تصدير قائمة الأسماء فقط؟')) return;

    // Trigger Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `نتائج_شعبة_${cls.name}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
function exportClassAssignments() {
    if (!selectedClassId) return alert('يرجى اختيار شعبة أولاً');

    const classes = JSON.parse(localStorage.getItem('classes') || '[]');
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls || !cls.students || cls.students.length === 0) return alert('لا يوجد طلاب في هذه الشعبة');

    const submissions = JSON.parse(localStorage.getItem('assignment_submissions') || '[]');
    const assignments = JSON.parse(localStorage.getItem('assignments') || '[]');

    let csvContent = "\ufeff";
    csvContent += "اسم الطالب,البريد الإلكتروني,الواجب,الحالة,تاريخ التسليم\n";

    let matchCount = 0;
    cls.students.forEach(student => {
        // Find all submissions for this student
        const studentSubmissions = submissions.filter(s => s.studentName === student.name);

        // Find assignments specifically targeting this class (or 'all')
        const filteredAssignments = assignments.filter(task =>
            task.targetClass === 'all' ||
            task.targetClass == selectedClassId ||
            task.targetClass == String(selectedClassId)
        );

        filteredAssignments.forEach(task => {
            const sub = studentSubmissions.find(s => s.assignmentId == task.id);
            const status = sub ? '✅ تم التسليم' : '❌ لم يسلم';
            const date = sub ? sub.date : '-';

            csvContent += `${student.name},${student.email},${task.title},${status},${date}\n`;
            if (sub) matchCount++;
        });

        if (filteredAssignments.length === 0) {
            csvContent += `${student.name},${student.email},لا توجد واجبات منشورة لهذه الشعبة,-,-\n`;
        }
    });

    if (matchCount === 0 && !confirm('لم يتم العثور على تسليمات لهذا الفصل. هل تريد تصدير الجدول فارغاً؟')) return;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.style.visibility = 'hidden';
    link.setAttribute("href", url);
    link.setAttribute("download", `واجبات_شعبة_${cls.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/* --- Competition Wizard Logic --- */

let currentCompStep = 1;
let compConfigData = {
    teams: [],
    questions: [], // Loaded from source
    lifelines: { delete2: true, friend: true },
    sourceType: ''
};

function openCompetitionSetup() {
    document.getElementById('competition-modal').classList.add('active');
    document.getElementById('modal-overlay').classList.add('active');
    history.pushState({ modalOpen: true }, "");
    nextCompStep(1); // Reset to step 1
}

function nextCompStep(step) {
    // Hide all steps
    document.querySelectorAll('.comp-wizard-step').forEach(el => el.style.display = 'none');

    // Show target step
    const target = document.getElementById(`comp-step-${step}`);
    if (target) {
        target.style.display = 'block';
        currentCompStep = step;

        // If entering Step 3 (Lobby), generate Code
        if (step === 3) {
            initLobby();
        }
    }
}

function selectCompSource(type, card) {
    compConfigData.sourceType = type;

    // UI Highlight
    document.querySelectorAll('.source-card').forEach(el => el.classList.remove('selected'));
    card.classList.add('selected');

    const contentArea = document.getElementById('comp-source-content');
    contentArea.innerHTML = '';

    if (type === 'bank') {
        const exams = JSON.parse(localStorage.getItem('exams') || '[]');
        if (exams.length === 0) {
            contentArea.innerHTML = '<p class="text-center">لا توجد اختبارات محفوظة. <br><a href="#" onclick="closeModal();openExamBuilder()">أنشئ اختباراً أولاً</a></p>';
            return;
        }

        let html = '<select id="bank-exam-select" class="main-select" style="background:#2c3e50; color:white; border:1px solid #f1c40f;">';
        html += '<option value="">اختر الاختبار...</option>';
        exams.forEach((ex, idx) => {
            html += `<option value="${idx}">${ex.title} (${ex.questions.length} سؤال)</option>`;
        });
        html += '</select>';
        contentArea.innerHTML = html;

    } else if (type === 'millionaire') {
        const exams = JSON.parse(localStorage.getItem('exams') || '[]');
        contentArea.innerHTML = `
            <div style="color:white; background:rgba(241, 196, 15, 0.1); padding:15px; border-radius:12px; border:1px solid #f1c40f;">
                <h4 style="color:#f1c40f;">📊 إعداد المليونير</h4>
                <p style="font-size:0.85rem; margin-bottom:10px;">اختر بنك الأسئلة الذي سيتم استخدامه في مسابقة المليونير:</p>
                <select id="millionaire-exam-select" class="main-select" style="background:#0c2461; color:white; border:1px solid #f1c40f; width:100%;">
                    <option value="">-- اختر اختباراً من البنك --</option>
                    ${exams.map((ex, idx) => `<option value="${idx}">${ex.title} (${ex.questions.length} سؤال)</option>`).join('')}
                </select>
                <p style="font-size:0.75rem; color:#f1c40f; margin-top:10px;">⚠️ ملاحظة: يفضل أن يحتوي الاختبار على 15 سؤالاً على الأقل لتغطية كافة مستويات الجائزة.</p>
            </div>
        `;

        // Auto-enable Millionaire features
        document.querySelectorAll('.feature-btn-card, .lifeline-pill').forEach(el => {
            if (el.innerText.includes('سلم') || el.innerText.includes('صوت') || el.innerText.includes('50') || el.innerText.includes('صديق') || el.innerText.includes('جمهور')) {
                el.classList.add('selected');
                const cb = el.querySelector('input[type="checkbox"]');
                if (cb) cb.checked = true;
            }
        });

    } else if (type === 'import') {
        contentArea.innerHTML = `
            <div style="text-align:center; dashed-border: 1px;">
                <p>قم برفع ملف Excel (Template) من Kahoot/Quizizz</p>
                <input type="file" class="file-input" style="max-width:300px;">
                <br><small style="color:#f1c40f;">محاكاة: سيتم تحميل أسئلة تجريبية عند الإطلاق</small>
            </div>
        `;
    }
}

function toggleCompFeature(feature, el) {
    el.classList.toggle('selected');
    const cb = el.querySelector('input[type="checkbox"]');
    if (cb) cb.checked = el.classList.contains('selected');

    // If it's a lifeline pill, we can add a small sound or effect
    if (el.classList.contains('lifeline-pill') && el.classList.contains('selected')) {
        console.log(`Feature ${feature} enabled`);
    }
}

function addQuickCompQuestion() {
    const text = document.getElementById('quick-q-text').value;
    const o1 = document.getElementById('quick-opt-1').value;
    const o2 = document.getElementById('quick-opt-2').value;
    const o3 = document.getElementById('quick-opt-3').value;
    const o4 = document.getElementById('quick-opt-4').value;

    if (!text || !o1 || !o2) return alert('أكمل البيانات (السؤال وأول خيارين على الأقل)');

    // Shuffle options logic would be here, but for simple MVP we assume opt 1 is correct index 0.
    // To make it real, we should shuffle.

    compConfigData.tempQuestions.push({
        text,
        options: [o1, o2, o3, o4].filter(x => x),
        correctIndex: 0
    });

    document.getElementById('quick-q-list').innerText = `${compConfigData.tempQuestions.length} أسئلة مضافة`;
    // Clear inputs
    document.getElementById('quick-q-text').value = '';
    document.querySelectorAll('[id^=quick-opt]').forEach(i => i.value = '');
}

function initLobby() {
    // Generate Code
    const code = Math.floor(100000 + Math.random() * 900000); // 6 digits
    document.getElementById('comp-code-display').innerText = code;

    // QR Code
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + '/student.html?code=' + code)}`;
    document.getElementById('comp-qr').src = qrUrl;

    // Simulate Players Joining
    let count = 0;
    const countEl = document.querySelector('#active-players-count span');
    const bar = document.getElementById('lobby-progress');

    // Reset bar
    bar.style.width = '0%';
    setTimeout(() => bar.style.width = '100%', 100); // Flash animation

    // Mock simulation
    const interval = setInterval(() => {
        count += Math.floor(Math.random() * 3);
        if (count > 30) count = 30;
        countEl.innerText = count;
        if (document.getElementById('comp-step-3').style.display === 'none') clearInterval(interval);
    }, 2000);
}

function activateCompetition() {
    // Collect Data
    const teams = [];
    for (let i = 1; i <= 5; i++) {
        teams.push(document.getElementById(`team-name-${i}`).value || `فريق ${i}`);
    }

    // Collect Questions
    let finalQuestions = [];
    let isMillionaire = compConfigData.sourceType === 'millionaire';

    if (compConfigData.sourceType === 'bank') {
        const select = document.getElementById('bank-exam-select');
        if (select && select.value) {
            const exams = JSON.parse(localStorage.getItem('exams') || '[]');
            finalQuestions = exams[select.value].questions;
        }
    } else if (compConfigData.sourceType === 'millionaire') {
        const select = document.getElementById('millionaire-exam-select');
        if (select && select.value) {
            const exams = JSON.parse(localStorage.getItem('exams') || '[]');
            finalQuestions = exams[select.value].questions;
        }
    } else {
        // Import / Default
        finalQuestions = [
            { text: "ماهي عاصمة السعودية؟", options: ["الرياض", "جدة", "مكة"], correctIndex: 0 },
            { text: "ناتج 5 * 5؟", options: ["20", "25", "30", "35"], correctIndex: 1 }
        ];
    }

    if (finalQuestions.length === 0) return alert('يجب اختيار أسئلة قبل البدء!');

    // Save to LS
    const compData = {
        isActive: true,
        type: isMillionaire ? 'millionaire' : 'classic',
        code: document.getElementById('comp-code-display').innerText,
        teams: teams,
        questions: finalQuestions,
        lifelines: {
            delete2: document.getElementById('comp-life-50').checked,
            friend: document.getElementById('comp-life-friend').checked,
            audience: document.getElementById('comp-life-audience').checked,
            time: document.getElementById('comp-life-time').checked
        },
        features: {
            ladder: document.getElementById('feat-ladder').checked,
            sounds: document.getElementById('feat-sounds').checked
        },
        startTime: Date.now()
    };

    localStorage.setItem('active_competition', JSON.stringify(compData));

    alert('🚀 تم إطلاق المسابقة بنجاح!\nيمكن للطلاب الانضمام الآن.');
    closeModal();
}
