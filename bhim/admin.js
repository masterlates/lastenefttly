import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, getDocs, updateDoc, writeBatch, onSnapshot, addDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

// =================================================================
// إعدادات Firebase الخاصة بك
// =================================================================
const firebaseConfig = {
    apiKey: "AIzaSyBOQxkkSNenLIUfiDlaGJYAPZhqPxycKiM",
    authDomain: "master-fsssg.firebaseapp.com",
    projectId: "master-fsssg",
    storageBucket: "master-fsssg.appspot.com",
    messagingSenderId: "1060173610204",
    appId: "1:1060173610204:web:f83e69c7a6010aec7b0819"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


// =================================================================
// ✅ تم تعديل هذه الدالة لإصلاح الأخطاء
// =================================================================
async function callSecureSendFunction(emailData) {
    try {
        // ✅ الإصلاح الأول: إضافة https:// إلى بداية الرابط
// غيّر هذا السطر
const netlifyFunctionUrl = "https://master-fsjegj.netlify.app/.netlify/functions/sendemail"; // <-- كلها حروف صغيرة الآن        
        console.log("📞 جاري استدعاء الخادم الآمن:", netlifyFunctionUrl);
        const response = await fetch(netlifyFunctionUrl, {
            method: "POST",
            body: JSON.stringify(emailData)
        });

        // ✅ الإصلاح الثاني: التحقق من أن الاستجابة ناجحة (ليست 404 أو 500)
        if (!response.ok) {
            // نطبع نص الخطأ الذي أرجعه الخادم لمساعدتنا على فهم المشكلة
            const errorText = await response.text();
            console.error(`❌ الخادم الآمن أرجع خطأ ${response.status}:`, errorText);
            return false; // نرجع 'فشل'
        }

        console.log("✅ تم استدعاء الخادم بنجاح.");
        return true; // نرجع 'نجاح'

    } catch (error) {
        // هذا الخطأ يحدث فقط إذا انقطع الإنترنت تماماً
        console.error("❌ فشل الاتصال بالخادم (مشكلة شبكة):", error);
        return false;
    }
}


// الكود المتبقي يبدأ عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const dashboard = document.getElementById('admin-dashboard');
    const loadingState = document.getElementById('loading-state');
    const unauthorizedState = document.getElementById('unauthorized-state');
    const applicationsTbody = document.getElementById('applications-tbody');
    const adminEmailHeader = document.getElementById('admin-email-header');
    const logoutBtn = document.getElementById('logout-btn');
    const masterFilter = document.getElementById('master-filter');
    const autoAcceptBtn = document.getElementById('auto-accept-btn');
    const checkAllVerified = document.getElementById('check-all-verified');
    const copyTableBtn = document.getElementById('copy-table-btn');
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    const exportWordBtn = document.getElementById('export-word-btn');
    // --- Modal DOM Elements ---
    const modal = document.getElementById('details-modal');
    const modalStudentName = document.getElementById('modal-student-name');
    const modalBody = document.getElementById('modal-body');
    const closeModalBtn = document.querySelector('.close-button');
    const modalApprove1Btn = document.getElementById('modal-approve1-btn');
    const modalApprove2Btn = document.getElementById('modal-approve2-btn');
    const modalRejectBtn = document.getElementById('modal-reject-btn');
    const modalSendEmailBtn = document.getElementById('modal-send-email-btn');

    // --- Event Listeners ---
    logoutBtn.addEventListener('click', () => signOut(auth));
    closeModalBtn.addEventListener('click', () => modal.style.display = 'none');
    copyTableBtn.addEventListener('click', copyTableForWord);
    exportPdfBtn.addEventListener('click', generateOfficialPDFReport);
    exportWordBtn.addEventListener('click', generateWordReport);
    window.addEventListener('click', (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    });

    let allApplications = []; 
    let mastersData = {};

    onAuthStateChanged(auth, async (user) => {
        if (user) {
            adminEmailHeader.textContent = user.email;
            if (await checkUserRole(user.uid)) {
                loadingState.style.display = 'none';
                dashboard.style.display = 'block';
                await initializeAdminPage();

                // تم تعطيل المراقب التلقائي بناءً على طلبك
                console.log("✅ المراقب التلقائي للإيميلات معطل حاليًا (وضع التجربة اليدوية).");

            } else {
                loadingState.style.display = 'none';
                unauthorizedState.style.display = 'block';
            }
        } else {
            window.location.href = "index.html";
        }
    });

    async function initializeAdminPage() {
        await loadMastersData();
        populateMasterFilter();
        await loadAllApplications();
        masterFilter.addEventListener('change', handleFilterChange);
        autoAcceptBtn.addEventListener('click', runAutoAcceptance);
        checkAllVerified.addEventListener('change', (e) => {
            document.querySelectorAll('.verify-checkbox').forEach(cb => {
                if (cb.offsetParent !== null) {
                    cb.checked = e.target.checked;
                    updateVerificationStatus(cb.dataset.appid, e.target.checked);
                }
            });
        });
    }
    
    // ... باقي الدوال تبقى كما هي دون تغيير ...
    async function loadMastersData() {
        const querySnapshot = await getDocs(collection(db, "masters"));
        querySnapshot.forEach(doc => {
            mastersData[doc.data().name] = doc.data().capacity;
        });
    }
    function populateMasterFilter() {
        Object.keys(mastersData).sort().forEach(masterName => {
            const option = new Option(masterName, masterName);
            masterFilter.add(option);
        });
    }
    function handleFilterChange() {
        const selectedMaster = masterFilter.value;
        if (selectedMaster === 'all') {
            displayApplications(allApplications);
        } else {
            const filteredApps = allApplications.filter(app => app.choix1 === selectedMaster || app.choix2 === selectedMaster);
            displayApplications(filteredApps);
        }
    }
    async function checkUserRole(uid) {
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        return userSnap.exists() && userSnap.data().role === 'admin';
    }
    async function loadAllApplications() {
        const querySnapshot = await getDocs(collection(db, "applications"));
        allApplications = [];
        querySnapshot.forEach(doc => {
            allApplications.push({ id: doc.id, ...doc.data() });
        });
        handleFilterChange();
    }
    function displayApplications(apps) {
        applicationsTbody.innerHTML = '';
        apps.forEach(appData => {
            const score = calculateScore(appData);
            const verifiedChecked = appData.verified ? 'checked' : '';
            let scoreClass = 'low';
            if (score >= 12) scoreClass = 'high';
            else if (score >= 10) scoreClass = 'medium';
            const row = document.createElement('tr');
            row.innerHTML = `
                <td style="text-align: center;"><input type="checkbox" class="verify-checkbox" data-appid="${appData.id}" onchange="window.updateVerificationStatus('${appData.id}', this.checked)" ${verifiedChecked}></td>
                <td>${appData['prenom-ar'] || ''} ${appData['nom-ar'] || ''}</td>
                <td class="score ${scoreClass}">${score.toFixed(2)}</td>
                <td>${appData.choix1 || 'N/A'}</td>
                <td>${appData.choix1_status || 'En cours'}</td>
                <td>${appData.choix2 || 'N/A'}</td>
                <td>${appData.choix2_status || 'En cours'}</td>
                <td class="action-buttons"><button onclick="window.viewApplicationDetails('${appData.id}')" title="عرض التفاصيل">👁️</button></td>
            `;
            applicationsTbody.appendChild(row);
        });
    }
    function calculateScore(data) {
        if (!data.studyYears || data.studyYears.length < 3) { return 0; }
        const parseFloatSafe = (val) => parseFloat(val) || 0;
        const parseIntSafe = (val) => parseInt(val) || 0;
        const year1 = parseFloatSafe(data.studyYears[0]?.moyenne);
        const year2 = parseFloatSafe(data.studyYears[1]?.moyenne);
        const year3 = parseFloatSafe(data.studyYears[2]?.moyenne);
        const principal1 = data.studyYears[0]?.session === 'Principale' ? 0.5 : 0;
        const principal2 = data.studyYears[1]?.session === 'Principale' ? 0.5 : 0;
        const principal3 = data.studyYears[2]?.session === 'Principale' ? 0.5 : 0;
        const credit1 = parseIntSafe(data.studyYears[0]?.credit);
        const credit2 = parseIntSafe(data.studyYears[1]?.credit);
        const credit3 = parseIntSafe(data.studyYears[2]?.credit);
        const totalCredits = credit1 + credit2 + credit3;
        const hasRepeated = data.studyYears.some(year => parseIntSafe(year.redoublement) > 0);
        let total = year1 + year2 + year3 + principal1 + principal2 + principal3;
        if (totalCredits >= 165) { total += 1; } else if (totalCredits >= 150) { total += 0.5; }
        if (!hasRepeated) { total += 1; }
        return total / 3;
    }
    function copyTableForWord() {
        const table = document.getElementById('applications-table');
        let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">';
        html += '<head><meta charset="utf-8"></head><body>';
        html += '<table border="1" style="border-collapse:collapse; direction:rtl; font-family:Arial, sans-serif;">';
        html += '<thead><tr>';
        table.querySelectorAll('thead th').forEach(th => {
            if (th.textContent.trim() !== 'إجراءات' && th.textContent.trim() !== 'تم التحقق') {
                html += `<th style="padding:5px; background-color:#f2f2f2; text-align:right;">${th.textContent.trim()}</th>`;
            }
        });
        html += '</tr></thead>';
        html += '<tbody>';
        table.querySelectorAll('tbody tr').forEach(tr => {
            html += '<tr>';
            tr.querySelectorAll('td').forEach((td, index) => {
                if (index >= 1 && index <= 6) { 
                    html += `<td style="padding:5px; text-align:right;">${td.textContent.trim()}</td>`;
                }
            });
            html += '</tr>';
        });
        html += '</tbody></table></body></html>';
        const blob = new Blob([html], { type: 'text/html' });
        const clipboardItem = new ClipboardItem({ 'text/html': blob });
        navigator.clipboard.write([clipboardItem]).then(() => {
            alert('تم نسخ الجدول بنجاح! يمكنك الآن لصقه مباشرة في Word.');
        }).catch(err => {
            console.error('Failed to copy table: ', err);
            alert('فشل نسخ الجدول.');
        });
    }
    window.updateVerificationStatus = async (appId, isChecked) => {
        const appRef = doc(db, "applications", appId);
        try {
            await updateDoc(appRef, { verified: isChecked });
            const app = allApplications.find(a => a.id === appId);
            if (app) app.verified = isChecked;
        } catch (error) {
            console.error("Error updating verification status:", error);
        }
    };
    async function runAutoAcceptance() {
        const selectedMaster = masterFilter.value;
        if (selectedMaster === 'all') { return alert("يرجى اختيار ماجستير محدد من قائمة الفلترة أولاً."); }
        if (!confirm(`سيتم الآن بدء عملية القبول التلقائي للماجستير: ${selectedMaster}.\nهل أنت متأكد؟`)) return;
        const capacity = mastersData[selectedMaster] || 0;
        if (capacity === 0) { return alert("خطأ: لم يتم العثور على طاقة الاستيعاب لهذا الماجستير."); }
        const batch = writeBatch(db);
        const firstChoiceApps = allApplications.filter(app => app.choix1 === selectedMaster && app.verified).sort((a, b) => calculateScore(b) - calculateScore(a));
        let acceptedCount = 0;
        firstChoiceApps.forEach(app => {
            const appRef = doc(db, "applications", app.id);
            if (acceptedCount < capacity) {
                batch.update(appRef, { choix1_status: "Accepté", choix2_status: "Refusé" });
                acceptedCount++;
            } else {
                batch.update(appRef, { choix1_status: "Liste d'attente" });
            }
        });
        if (acceptedCount < capacity) {
            const alreadyProcessedIds = new Set(firstChoiceApps.map(app => app.id));
            const secondChoiceApps = allApplications.filter(app => app.choix2 === selectedMaster && app.verified && !alreadyProcessedIds.has(app.id) && app.choix1_status !== "Accepté").sort((a, b) => calculateScore(b) - calculateScore(a));
            secondChoiceApps.forEach(app => {
                const appRef = doc(db, "applications", app.id);
                if (acceptedCount < capacity) {
                    batch.update(appRef, { choix2_status: "Accepté" });
                    acceptedCount++;
                } else {
                    batch.update(appRef, { choix2_status: "Liste d'attente" });
                }
            });
        }
        
        try {
            await batch.commit();
            alert(`اكتملت العملية بنجاح! تم قبول ${acceptedCount} مترشحًا.`);
            await loadAllApplications();
        } catch (error) {
            console.error("Error during auto-acceptance:", error);
            alert("حدث خطأ أثناء تنفيذ العملية.");
        }
    }
    
    window.viewApplicationDetails = (appId) => {
        const appData = allApplications.find(app => app.id === appId);
        if (!appData) return;
        modalStudentName.textContent = `تفاصيل: ${appData['prenom-ar']} ${appData['nom-ar']}`;
        const val = (field) => field || 'غير متوفر';
        let detailsHtml = `<h4><i class="fas fa-user icon"></i> معلومات شخصية</h4><div class="details-grid">` +
            `<div class="detail-item"><strong>الاسم بالعربية:</strong> <span>${val(appData['prenom-ar'])} ${val(appData['nom-ar'])}</span></div>` +
            `<div class="detail-item"><strong>الاسم بالفرنسية:</strong> <span>${val(appData['prenom-fr'])} ${val(appData['nom-fr'])}</span></div>` +
            `<div class="detail-item"><strong>بطاقة التعريف:</strong> <span>${val(appData.cin)}</span></div>` +
            `<div class="detail-item"><strong>تاريخ الميلاد:</strong> <span>${val(appData['date-naissance'])}</span></div>` +
            `<div class="detail-item"><strong>مكان الميلاد:</strong> <span>${val(appData['lieu-naissance'])}</span></div>` +
            `<div class="detail-item"><strong>الجنسية:</strong> <span>${val(appData.nationalite)}</span></div>` +
            `<div class="detail-item"><strong>الجنس:</strong> <span>${val(appData.sexe)}</span></div>` +
            `<div class="detail-item"><strong>الوضع الحالي:</strong> <span>${val(appData.statut)}</span></div>` +
            `<div class="detail-item"><strong>البريد الإلكتروني:</strong> <span>${val(appData.email)}</span></div>` +
            `<div class="detail-item"><strong>الهاتف:</strong> <span>${val(appData.telephone)}</span></div>` +
            `<div class="detail-item"><strong>العنوان:</strong> <span>${val(appData.adresse)}</span></div>` +
            `<div class="detail-item"><strong>الرمز البريدي:</strong> <span>${val(appData['code-postal'])}</span></div>` +
            (appData.photoBase64 ? `<div class="detail-item"><strong>الصورة:</strong> <img src="${appData.photoBase64}" class="student-photo"></div>` : '') +
            `</div><hr><h4><i class="fas fa-graduation-cap icon"></i> البكالوريا</h4><div class="details-grid">` +
            `<div class="detail-item"><strong>سنة البكالوريا:</strong> <span>${val(appData['bac-year'])}</span></div>` +
            `<div class="detail-item"><strong>الشعبة:</strong> <span>${val(appData['bac-section'])}</span></div>` +
            `<div class="detail-item"><strong>المعدل:</strong> <span>${val(appData['bac-moyenne'])}</span></div>` +
            `<div class="detail-item"><strong>الدورة:</strong> <span>${val(appData['bac-session'])}</span></div>` +
            `</div><hr><h4><i class="fas fa-book-open icon"></i> الشهادة الجامعية</h4><div class="details-grid">` +
            `<div class="detail-item"><strong>نوع الشهادة:</strong> <span>${val(appData['diplome-nature'])}</span></div>` +
            `<div class="detail-item"><strong>التخصص:</strong> <span>${val(appData['diplome-specialite'])}</span></div>` +
            `<div class="detail-item"><strong>سنة الحصول عليها:</strong> <span>${val(appData['diplome-year'])}</span></div>` +
            `<div class="detail-item"><strong>المؤسسة:</strong> <span>${val(appData['diplome-etab'])}</span></div>` +
            `</div><hr><h4><i class="fas fa-university icon"></i> المسار الجامعي</h4>`;
        if (appData.studyYears && appData.studyYears.length > 0) {
            appData.studyYears.forEach((year, index) => {
                detailsHtml += `<strong>السنة ${index + 1}:</strong><div class="details-grid">` +
                `<div class="detail-item"><strong>السنة الجامعية:</strong> <span>${val(year.year)}</span></div>` +
                `<div class="detail-item"><strong>المؤسسة:</strong> <span>${val(year.etablissement)}</span></div>` +
                `<div class="detail-item"><strong>الشعبة:</strong> <span>${val(year.filiere)}</span></div>` +
                `<div class="detail-item"><strong>المعدل:</strong> <span>${val(year.moyenne)}</span></div>` +
                `<div class="detail-item"><strong>الرصيد:</strong> <span>${val(year.credit)}</span></div>` +
                `<div class="detail-item"><strong>الدورة:</strong> <span>${val(year.session)}</span></div>` +
                `<div class="detail-item"><strong>عدد مرات الرسوب:</strong> <span>${val(year.redoublement)}</span></div>` +
                `</div>`;
            });
        }
        detailsHtml += `<hr><h4><i class="fas fa-list-ol icon"></i> اختيارات الماجستير</h4><div class="details-grid">` +
            `<div class="detail-item"><strong>الاختيار الأول:</strong> <span>${val(appData.choix1)}</span></div>` +
            `<div class="detail-item"><strong>الاختيار الثاني:</strong> <span>${val(appData.choix2)}</span></div>` +
            `</div><hr><h4><i class="fas fa-question-circle icon"></i> أسئلة إضافية</h4><div class="details-grid">` +
            `<div class="detail-item"><strong>عضو في نادٍ؟</strong> <span>${val(appData['membre-club'])}</span></div>` +
            `<div class="detail-item"><strong>عدد التدريبات:</strong> <span>${val(appData['stages-count'])}</span></div>` +
            `<div class="detail-item"><strong>عدد الدورات التكوينية:</strong> <span>${val(appData['formations-count'])}</span></div>` +
            `</div>`;
        detailsHtml += `<hr><h4><i class="fas fa-folder-open icon"></i> الملفات المرفوعة</h4><div class="details-grid">`;
        if (appData.diplomaFileUrl) {
            detailsHtml += `<div class="detail-item"><strong>شهادة:</strong> <span><a href="${appData.diplomaFileUrl}" target="_blank" class="edit-button">فتح الملف</a></span></div>`;
        } else {
            detailsHtml += `<div class="detail-item"><strong>شهادة:</strong> <span>لم يتم الرفع</span></div>`;
        }
        if (appData.gradesFileUrl) {
            detailsHtml += `<div class="detail-item"><strong>بطاقات الأعداد:</strong> <span><a href="${appData.gradesFileUrl}" target="_blank" class="edit-button">فتح الملف</a></span></div>`;
        } else {
            detailsHtml += `<div class="detail-item"><strong>بطاقات الأعداد:</strong> <span>لم يتم الرفع</span></div>`;
        }
        detailsHtml += `</div>`;
        modalBody.innerHTML = detailsHtml;
        modalApprove1Btn.onclick = () => updateApplicationStatus(appData.id, { choix1_status: 'Accepté', choix2_status: 'Refusé' });
        modalApprove2Btn.onclick = () => updateApplicationStatus(appData.id, { choix1_status: 'Refusé', choix2_status: 'Accepté' });
        modalRejectBtn.onclick = () => updateApplicationStatus(appData.id, { choix1_status: 'Refusé', choix2_status: 'Refusé' });
        
        modalSendEmailBtn.onclick = async () => {
            let emailSent = false;
            let studentIsAccepted = false;
            if (appData.choix1_status === 'Accepté') {
                studentIsAccepted = true;
                alert(`سيتم الآن إرسال إيميل قبول للطالب في الاختيار الأول: ${appData.choix1}`);
                const success = await callSecureSendFunction({
                    email: appData.email,
                    studentName: `${appData['prenom-ar']} ${appData['nom-ar']}`,
                    masterProgram: appData.choix1,
                });
                if (success) {
                    await updateDoc(doc(db, "applications", appId), { notified1: true });
                    emailSent = true;
                }
            } 
            else if (appData.choix2_status === 'Accepté') {
                studentIsAccepted = true;
                alert(`سيتم الآن إرسال إيميل قبول للطالب في الاختيار الثاني: ${appData.choix2}`);
                const success = await callSecureSendFunction({
                    email: appData.email,
                    studentName: `${appData['prenom-ar']} ${appData['nom-ar']}`,
                    masterProgram: appData.choix2,
                });
                if (success) {
                    await updateDoc(doc(db, "applications", appId), { notified2: true });
                    emailSent = true;
                }
            }
            if (studentIsAccepted) {
                if (emailSent) {
                    alert("تم إرسال الإيميل بنجاح!");
                } else {
                    alert("فشل إرسال الإيميل. تحقق من الـ console في المتصفح ومن logs الدالة في Netlify.");
                }
            } else {
                alert("لم يتم إرسال الإيميل. يجب أن تكون حالة الطالب 'Accepté' أولاً.");
            }
        };

        modal.style.display = 'block';
    };
    async function updateApplicationStatus(appId, statuses) {
        if (!confirm(`هل أنت متأكد من هذا الإجراء اليدوي؟`)) return;
        try {
            const appRef = doc(db, "applications", appId);
            await updateDoc(appRef, statuses);
            alert("تم تحديث حالة المترشح بنجاح");
            modal.style.display = 'none';
            await loadAllApplications();
        } catch (error) {
            console.error("Error updating status: ", error);
            alert("حدث خطأ أثناء تحديث الحالة.");
        }
    }
    async function generateOfficialPDFReport() {
        const selectedMaster = masterFilter.value;
        if (selectedMaster === 'all') { return alert("يرجى اختيار ماجستير محدد من قائمة الفلترة أولاً لإنشاء التقرير."); }
        alert("جاري تحضير التقرير...");
    
    
        const headerImageBase64 = "الصق هنا بيانات صورة الرأس (1.PNG)";
        const footerImageBase64 = "الصق هنا بيانات صورة التذييل (2.PNG)";
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'pt', 'a4');
        const page_width = doc.internal.pageSize.getWidth();
        const margin = 40;
        doc.addFileToVFS('Amiri-Regular.ttf', amiriRegularBase64);
        doc.addFileToVFS('Amiri-Bold.ttf', amiriBoldBase64);
        doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
        doc.addFont('Amiri-Bold.ttf', 'Amiri', 'bold');
        const drawHeader = () => { if (headerImageBase64 && !headerImageBase64.includes("الصق هنا")) doc.addImage(headerImageBase64, 'PNG', margin, 20, page_width - (2 * margin), 70); };
        const drawFooter = () => { if (footerImageBase64 && !footerImageBase64.includes("الصق هنا")) doc.addImage(footerImageBase64, 'PNG', margin, doc.internal.pageSize.getHeight() - 50, page_width - (2 * margin), 35); };
        const drawPageContent = (pageTitle, tables) => {
            doc.setFont('Amiri', 'bold').setFontSize(16);
            doc.text(pageTitle, page_width / 2, 120, { align: 'center' });
            let yPos = 150;
            tables.forEach(tableData => {
                doc.setFont('Amiri', 'bold').setFontSize(12);
                doc.text(tableData.title, page_width / 2, yPos, { align: 'center' });
                yPos += 20;
                doc.autoTable({
                    startY: yPos,
                    head: [['Rang', 'CIN/Passeport', 'Nom & Prénom', 'Établissement', 'Type de diplôme', 'Spécialité', 'Score']],
                    body: tableData.rows,
                    theme: 'grid',
                    headStyles: { font: 'Helvetica', fontStyle: 'bold', fillColor: [220, 220, 220], textColor: 0, halign: 'center' },
                    columnStyles: { 2: { font: 'Amiri' }, 3: { font: 'Amiri' }, 4: { font: 'Amiri' }, 5: { font: 'Amiri' } },
                    didDrawPage: (data) => { drawHeader(); drawFooter(); },
                    margin: { top: 100, bottom: 60 }
                });
                yPos = doc.lastAutoTable.finalY + 30;
            });
        };
        
        const hostInstitution = "كلية العلوم القانونية والاقتصادية والتصرف بجندوبة";
        const admitted = allApplications.filter(app => (app.choix1 === selectedMaster && app.choix1_status === 'Accepté') || (app.choix2 === selectedMaster && app.choix2_status === 'Accepté'));
        const admittedHost = admitted.filter(app => app['diplome-etab'] === hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const admittedOther = admitted.filter(app => app['diplome-etab'] !== hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const waitlisted = allApplications.filter(app => (app.choix1 === selectedMaster && app.choix1_status === "Liste d'attente") || (app.choix2 === selectedMaster && app.choix2_status === "Liste d'attente"));
        const waitlistedHost = waitlisted.filter(app => app['diplome-etab'] === hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const waitlistedOther = waitlisted.filter(app => app['diplome-etab'] !== hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const formatForTable = (apps) => apps.map((app, index) => [
            index + 1, app.cin, `${app['nom-fr']} ${app['prenom-fr']}`,
            app['diplome-etab'], app['diplome-nature'], app['diplome-specialite'],
            calculateScore(app).toFixed(2)
        ]);
        
        drawHeader();
        drawFooter();
        
        drawPageContent(selectedMaster + ' - Admis', [
            { title: "Candidatures de l'établissement d'accueil", rows: formatForTable(admittedHost) },
            { title: "Candidatures des autres établissements", rows: formatForTable(admittedOther) }
        ]);
        if (waitlistedHost.length > 0 || waitlistedOther.length > 0) {
            doc.addPage();
            drawHeader();
            drawFooter();
            drawPageContent(selectedMaster + ' - Liste d\'attente', [
                { title: "Candidatures de l'établissement d'accueil", rows: formatForTable(waitlistedHost) },
                { title: "Candidatures des autres établissements", rows: formatForTable(waitlistedOther) }
            ]);
        }
        
        doc.save(`Rapport_${selectedMaster.replace(/[^a-zA-Z]/g, '')}.pdf`);
    }
    
    async function generateWordReport() {
        const selectedMaster = masterFilter.value;
        if (selectedMaster === 'all') { return alert("يرجى اختيار ماجستير محدد من قائمة الفلترة أولاً."); }
        alert("جاري تحضير ملف Word...");
        const headerImageBase64 = "الصق هنا بيانات Base64 الخاصة بصورة الرأس (1.PNG)";
        const hostInstitution = "كلية العلوم القانونية والاقتصادية والتصرف بجندوبة";
        const admitted = allApplications.filter(app => (app.choix1 === selectedMaster && app.choix1_status === 'Accepté') || (app.choix2 === selectedMaster && app.choix2_status === 'Accepté'));
        const admittedHost = admitted.filter(app => app['diplome-etab'] === hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const admittedOther = admitted.filter(app => app['diplome-etab'] !== hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const waitlisted = allApplications.filter(app => (app.choix1 === selectedMaster && app.choix1_status === "Liste d'attente") || (app.choix2 === selectedMaster && app.choix2_status === "Liste d'attente"));
        const waitlistedHost = waitlisted.filter(app => app['diplome-etab'] === hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const waitlistedOther = waitlisted.filter(app => app['diplome-etab'] !== hostInstitution).sort((a, b) => calculateScore(b) - calculateScore(a));
        const createHtmlTable = (apps, rankStart = 1) => { /* ... محتوى الدالة ... */ };
        const createSection = (title, subtitle, apps) => { /* ... محتوى الدالة ... */ };
        let htmlContent = `...`;
        const blob = new Blob([htmlContent], { type: 'application/msword' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Rapport_${selectedMaster.replace(/[^a-zA-Z]/g, '')}.doc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});