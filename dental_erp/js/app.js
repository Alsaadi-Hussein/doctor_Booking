/* ============================================
   Dental ERP System - Complete Application Logic
   نظام إدارة عيادة الأسنان المتكامل
   ============================================ */

'use strict';

// ============ STATE & DATA ============

const DB_KEY = 'dentalErpData';

const DEFAULT_DATA = {
  patients: [],
  diagnoses: [],
  appointments: [],
  invoices: [],
  doctors: [
    { id: 'D001', name: 'د. أحمد محمد السلامة', specialty: 'طبيب أسنان عام', phone: '0501111111' },
    { id: 'D002', name: 'د. فاطمة علي القحطاني', specialty: 'تقويم الأسنان', phone: '0502222222' },
    { id: 'D003', name: 'د. خالد عبدالله الشمري', specialty: 'زراعة الأسنان', phone: '0503333333' },
  ],
  treatmentTypes: [
    { id: 'T01', name: 'فحص ومراجعة', sessions: 1, duration: 30, cost: 100, icon: 'fa-stethoscope', desc: 'فحص شامل للأسنان واللثة' },
    { id: 'T02', name: 'تنظيف الأسنان', sessions: 2, duration: 45, cost: 150, icon: 'fa-tooth', desc: 'إزالة الجير والترسبات' },
    { id: 'T03', name: 'حشو الأسنان', sessions: 2, duration: 60, cost: 250, icon: 'fa-fill', desc: 'حشو التسوس بالمواد المركبة' },
    { id: 'T04', name: 'علاج العصب (جذور)', sessions: 4, duration: 90, cost: 900, icon: 'fa-procedures', desc: 'علاج التهاب العصب وقناة الجذر' },
    { id: 'T05', name: 'خلع السن', sessions: 1, duration: 45, cost: 150, icon: 'fa-minus-circle', desc: 'خلع السن البسيط أو الجراحي' },
    { id: 'T06', name: 'تركيب تاج', sessions: 3, duration: 60, cost: 1500, icon: 'fa-crown', desc: 'تركيب تاج سيراميك أو زيركون' },
    { id: 'T07', name: 'زراعة الأسنان', sessions: 6, duration: 120, cost: 5000, icon: 'fa-syringe', desc: 'زراعة سن اصطناعي متكامل' },
    { id: 'T08', name: 'تقويم الأسنان', sessions: 24, duration: 30, cost: 8000, icon: 'fa-align-center', desc: 'تقويم الأسنان بالحدادة أو الشفاف' },
    { id: 'T09', name: 'ابتسامة هوليود', sessions: 4, duration: 90, cost: 12000, icon: 'fa-smile', desc: 'قشور البورسلين والفينير' },
    { id: 'T10', name: 'تبييض الأسنان', sessions: 2, duration: 60, cost: 600, icon: 'fa-sun', desc: 'تبييض الأسنان بالليزر أو الجل' },
  ],
  settings: {
    clinicName: 'عيادة الأسنان المتكاملة',
    clinicPhone: '0501234567',
    clinicAddress: 'الرياض، حي العليا',
    username: 'admin',
    password: '1234',
    currentUser: 'د. أحمد محمد'
  },
  idCounters: { patient: 1, diagnosis: 1, appointment: 1, invoice: 1, doctor: 4, treatment: 11 }
};

let AppData = {};
let currentPatientId = null;
let currentDiagnosisId = null;
let selectedTeeth = {};
let currentToothNum = null;
let currentPage = 'dashboard';

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('currentDate').textContent = formatDate(new Date());
});

function loadData() {
  const saved = localStorage.getItem(DB_KEY);
  if (saved) {
    try {
      AppData = JSON.parse(saved);
      // Merge missing default treatmentTypes
      if (!AppData.treatmentTypes || AppData.treatmentTypes.length === 0) {
        AppData.treatmentTypes = DEFAULT_DATA.treatmentTypes;
      }
      if (!AppData.settings) AppData.settings = DEFAULT_DATA.settings;
      if (!AppData.doctors || AppData.doctors.length === 0) AppData.doctors = DEFAULT_DATA.doctors;
    } catch (e) { AppData = JSON.parse(JSON.stringify(DEFAULT_DATA)); }
  } else {
    AppData = JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

function saveData() {
  localStorage.setItem(DB_KEY, JSON.stringify(AppData));
}

function setupEventListeners() {
  document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
  document.getElementById('menuToggle').addEventListener('click', toggleSidebar);

  document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      showPage(link.dataset.page);
    });
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });
}

// ============ AUTHENTICATION ============

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  const err = document.getElementById('loginError');

  if (username === AppData.settings.username && password === AppData.settings.password) {
    err.style.display = 'none';
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('currentUserName').textContent = AppData.settings.currentUser;
    document.getElementById('topbarUserName').textContent = AppData.settings.currentUser.split(' ')[1] || AppData.settings.currentUser;
    showPage('dashboard');
    buildDentalChart();
  } else {
    err.style.display = 'flex';
  }
}

function logout() {
  showConfirm('تسجيل الخروج', 'هل تريد تسجيل الخروج من النظام؟', () => {
    document.getElementById('app').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
  });
}

// ============ NAVIGATION ============

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (window.innerWidth <= 900) {
    const isOpen = sidebar.classList.toggle('open');
    if (backdrop) backdrop.classList.toggle('show', isOpen);
  }
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (backdrop) backdrop.classList.remove('show');
}

function showPage(page) {
  if (window.innerWidth <= 900) closeSidebar();

  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  const target = document.getElementById(`page-${page}`);
  if (target) { target.style.display = 'block'; }

  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (activeLink) activeLink.classList.add('active');

  document.querySelectorAll('#mobileNav .mob-nav-btn[data-page]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  const titles = {
    dashboard: 'لوحة التحكم', patients: 'المرضى', diagnosis: 'التشخيص',
    appointments: 'المواعيد', treatments: 'أنواع العلاجات', billing: 'الفواتير والمحاسبة',
    reports: 'التقارير', doctors: 'الأطباء', settings: 'الإعدادات'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  currentPage = page;

  const renders = {
    dashboard: renderDashboard,
    patients: renderPatients,
    diagnosis: renderDiagnosis,
    appointments: renderAppointments,
    treatments: renderTreatments,
    billing: renderBilling,
    reports: renderReports,
    doctors: renderDoctors,
    settings: renderSettings
  };
  if (renders[page]) renders[page]();
  updateBadges();
}

// ============ DASHBOARD ============

function renderDashboard() {
  const today = new Date().toISOString().split('T')[0];
  const todayAppts = AppData.appointments.filter(a => a.date === today && a.status === 'scheduled');
  const pendingDiag = AppData.diagnoses.filter(d => d.status === 'pending');
  const totalRevenue = AppData.invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
  const upcomingAppts = AppData.appointments
    .filter(a => a.date >= today && a.status === 'scheduled')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 5);

  document.getElementById('statPatients').textContent = AppData.patients.length;
  document.getElementById('statTodayAppt').textContent = todayAppts.length;
  document.getElementById('statPendingDiag').textContent = pendingDiag.length;
  document.getElementById('statRevenue').textContent = totalRevenue.toLocaleString();
  document.getElementById('todayApptCount').textContent = todayAppts.length;

  // Today Appointments
  const todayList = document.getElementById('todayAppointmentsList');
  if (todayAppts.length === 0) {
    todayList.innerHTML = '<div class="empty-state-sm"><i class="fas fa-calendar"></i><p>لا توجد مواعيد اليوم</p></div>';
  } else {
    todayList.innerHTML = todayAppts.map(a => {
      const patient = getPatient(a.patientId);
      const treatment = getTreatment(a.treatmentTypeId);
      return `<div class="dashboard-list-item">
        <div class="list-avatar"><i class="fas fa-user"></i></div>
        <div class="list-info">
          <div class="list-name">${patient ? patient.name : 'غير محدد'}</div>
          <div class="list-sub">${treatment ? treatment.name : ''} - ${a.time}</div>
        </div>
        <span class="status-badge badge-scheduled">مجدول</span>
      </div>`;
    }).join('');
  }

  // Recent Patients
  const recentList = document.getElementById('recentPatientsList');
  const recent = [...AppData.patients].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  if (recent.length === 0) {
    recentList.innerHTML = '<div class="empty-state-sm"><i class="fas fa-users"></i><p>لا يوجد مرضى</p></div>';
  } else {
    recentList.innerHTML = recent.map(p => `
      <div class="dashboard-list-item" onclick="openViewPatient('${p.id}')" style="cursor:pointer">
        <div class="list-avatar"><i class="fas fa-user"></i></div>
        <div class="list-info">
          <div class="list-name">${p.name}</div>
          <div class="list-sub">${p.phone} - ${p.age} سنة</div>
        </div>
        <small class="text-muted">${formatDate(p.createdAt)}</small>
      </div>`).join('');
  }

  // Treatment Stats
  const statsDiv = document.getElementById('treatmentStatsChart');
  const treatCounts = {};
  AppData.appointments.forEach(a => {
    const t = getTreatment(a.treatmentTypeId);
    if (t) treatCounts[t.name] = (treatCounts[t.name] || 0) + 1;
  });
  const maxCount = Math.max(...Object.values(treatCounts), 1);
  if (Object.keys(treatCounts).length === 0) {
    statsDiv.innerHTML = '<div class="empty-state-sm"><i class="fas fa-chart-pie"></i><p>لا توجد بيانات</p></div>';
  } else {
    statsDiv.innerHTML = '<div class="treatment-stats-list">' +
      Object.entries(treatCounts).sort((a,b) => b[1]-a[1]).slice(0,6).map(([name, count]) => `
        <div class="treatment-stat-item">
          <div class="treatment-stat-label"><span>${name}</span><span>${count}</span></div>
          <div class="treatment-stat-bar"><div class="treatment-stat-fill" style="width:${(count/maxCount*100)}%"></div></div>
        </div>`).join('') + '</div>';
  }

  // Upcoming Appointments
  const upcomingList = document.getElementById('upcomingAppointmentsList');
  if (upcomingAppts.length === 0) {
    upcomingList.innerHTML = '<div class="empty-state-sm"><i class="fas fa-calendar-alt"></i><p>لا توجد مواعيد قادمة</p></div>';
  } else {
    upcomingList.innerHTML = upcomingAppts.map(a => {
      const patient = getPatient(a.patientId);
      const treatment = getTreatment(a.treatmentTypeId);
      return `<div class="dashboard-list-item">
        <div class="list-avatar" style="background:var(--success-light);color:var(--success-dark)"><i class="fas fa-calendar"></i></div>
        <div class="list-info">
          <div class="list-name">${patient ? patient.name : 'غير محدد'}</div>
          <div class="list-sub">${formatDate(a.date)} - ${a.time}</div>
        </div>
        <small>${treatment ? treatment.name : ''}</small>
      </div>`;
    }).join('');
  }
}

// ============ PATIENTS ============

function renderPatients() {
  renderPatientsTable(AppData.patients);
  document.getElementById('badgePatients').textContent = AppData.patients.length;
}

function renderPatientsTable(patients) {
  const tbody = document.getElementById('patientsTbody');
  if (patients.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-row"><i class="fas fa-users"></i><br>لا يوجد مرضى مسجلون</td></tr>';
    return;
  }
  tbody.innerHTML = patients.map(p => {
    const diagCount = AppData.diagnoses.filter(d => d.patientId === p.id).length;
    return `<tr>
      <td><strong class="text-primary">${p.id}</strong></td>
      <td><div style="font-weight:600">${p.name}</div></td>
      <td>${p.gender}</td>
      <td>${p.age} سنة</td>
      <td dir="ltr">${p.phone}</td>
      <td>${p.bloodType || '-'}</td>
      <td>${formatDate(p.createdAt)}</td>
      <td>
        <span class="status-badge ${diagCount > 0 ? 'badge-completed' : 'badge-pending'}">
          ${diagCount} ${diagCount === 0 ? '(لا يوجد)' : 'تشخيص'}
        </span>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn-icon view" onclick="openViewPatient('${p.id}')" title="عرض الملف"><i class="fas fa-eye"></i></button>
          <button class="btn-icon success" onclick="openDiagnosisForPatient('${p.id}')" title="تشخيص جديد"><i class="fas fa-stethoscope"></i></button>
          <button class="btn-icon edit" onclick="openAppointmentForPatient('${p.id}')" title="حجز موعد"><i class="fas fa-calendar-plus"></i></button>
          <button class="btn-icon delete" onclick="deletePatient('${p.id}')" title="حذف"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function filterPatients() {
  const search = document.getElementById('searchPatients').value.toLowerCase();
  const gender = document.getElementById('filterGender').value;
  const filtered = AppData.patients.filter(p =>
    (p.name.toLowerCase().includes(search) || p.phone.includes(search) || p.id.toLowerCase().includes(search)) &&
    (!gender || p.gender === gender)
  );
  renderPatientsTable(filtered);
}

function saveNewPatient() {
  const name = document.getElementById('patientName').value.trim();
  const phone = document.getElementById('patientPhone').value.trim();
  const age = document.getElementById('patientAge').value;
  const gender = document.getElementById('patientGender').value;
  const bloodType = document.getElementById('patientBloodType').value;
  const email = document.getElementById('patientEmail').value.trim();
  const address = document.getElementById('patientAddress').value.trim();
  const allergies = document.getElementById('patientAllergies').value.trim();
  const medHistory = document.getElementById('patientMedHistory').value.trim();

  if (!name || !phone || !age || !gender) {
    showToast('يرجى ملء الحقول الإلزامية', 'error');
    return;
  }

  const id = 'P' + String(AppData.idCounters.patient++).padStart(4, '0');
  const patient = {
    id, name, phone, age: parseInt(age), gender, bloodType, email, address,
    allergies, medHistory, createdAt: new Date().toISOString().split('T')[0]
  };

  AppData.patients.push(patient);
  saveData();
  closeModal('modalNewPatient');
  document.getElementById('formNewPatient').reset();
  showToast(`تم تسجيل المريض ${name} بنجاح`, 'success');
  if (currentPage === 'patients') renderPatients();
  if (currentPage === 'dashboard') renderDashboard();
  updateBadges();
}

function deletePatient(id) {
  const patient = getPatient(id);
  showConfirm('حذف المريض', `هل أنت متأكد من حذف المريض "${patient.name}"؟ سيتم حذف جميع بياناته.`, () => {
    AppData.patients = AppData.patients.filter(p => p.id !== id);
    AppData.diagnoses = AppData.diagnoses.filter(d => d.patientId !== id);
    AppData.appointments = AppData.appointments.filter(a => a.patientId !== id);
    AppData.invoices = AppData.invoices.filter(i => i.patientId !== id);
    saveData();
    showToast('تم حذف المريض وجميع بياناته', 'success');
    renderPatients();
    updateBadges();
  });
}

function openViewPatient(patientId) {
  currentPatientId = patientId;
  const patient = getPatient(patientId);
  if (!patient) return;

  document.getElementById('viewPatientTitle').innerHTML = `<i class="fas fa-user"></i> ملف المريض - ${patient.name}`;

  const diagnoses = AppData.diagnoses.filter(d => d.patientId === patientId);
  const appointments = AppData.appointments.filter(a => a.patientId === patientId);
  const invoices = AppData.invoices.filter(i => i.patientId === patientId);

  const body = `
    <div class="patient-profile">
      <div class="patient-profile-sidebar">
        <div class="profile-avatar"><i class="fas fa-user"></i></div>
        <div class="profile-name">${patient.name}</div>
        <div class="profile-id">${patient.id}</div>
        <div class="profile-info-item"><i class="fas fa-venus-mars"></i> ${patient.gender}</div>
        <div class="profile-info-item"><i class="fas fa-birthday-cake"></i> ${patient.age} سنة</div>
        <div class="profile-info-item"><i class="fas fa-phone"></i> <span dir="ltr">${patient.phone}</span></div>
        ${patient.email ? `<div class="profile-info-item"><i class="fas fa-envelope"></i> ${patient.email}</div>` : ''}
        <div class="profile-info-item"><i class="fas fa-tint"></i> فصيلة الدم: ${patient.bloodType || 'غير محدد'}</div>
        ${patient.allergies ? `<div class="profile-info-item"><i class="fas fa-exclamation-circle"></i> حساسية: ${patient.allergies}</div>` : ''}
        ${patient.address ? `<div class="profile-info-item"><i class="fas fa-map-marker-alt"></i> ${patient.address}</div>` : ''}
        <div class="profile-info-item"><i class="fas fa-calendar"></i> تاريخ التسجيل: ${formatDate(patient.createdAt)}</div>
        ${patient.medHistory ? `<div class="profile-info-item" style="flex-direction:column;align-items:flex-start;gap:4px"><i class="fas fa-file-medical"></i> <small style="opacity:0.85">${patient.medHistory}</small></div>` : ''}
      </div>
      <div class="patient-profile-content">
        <div class="profile-tabs">
          <button class="profile-tab active" onclick="switchProfileTab(this,'tab-history')">السجل الطبي</button>
          <button class="profile-tab" onclick="switchProfileTab(this,'tab-diagnoses')">التشخيصات (${diagnoses.length})</button>
          <button class="profile-tab" onclick="switchProfileTab(this,'tab-appointments')">المواعيد (${appointments.length})</button>
          <button class="profile-tab" onclick="switchProfileTab(this,'tab-invoices')">الفواتير (${invoices.length})</button>
        </div>

        <div id="tab-history" class="profile-section active">
          ${buildPatientHistory(patientId)}
        </div>
        <div id="tab-diagnoses" class="profile-section">
          ${diagnoses.length === 0 ? '<div class="empty-state-sm"><i class="fas fa-clipboard"></i><p>لا توجد تشخيصات لهذا المريض</p></div>' :
            diagnoses.map(d => `
              <div class="history-item">
                <div class="history-dot diag"><i class="fas fa-stethoscope"></i></div>
                <div class="history-text">
                  <div class="history-title">${d.id} - ${d.teeth.length} سن متضرر</div>
                  <div class="history-date">${formatDate(d.date)}</div>
                  <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">${d.generalNotes || ''}</div>
                </div>
                <button class="btn-sm" onclick="openViewDiagnosis('${d.id}')">عرض</button>
              </div>`).join('')}
        </div>
        <div id="tab-appointments" class="profile-section">
          ${appointments.length === 0 ? '<div class="empty-state-sm"><i class="fas fa-calendar"></i><p>لا توجد مواعيد</p></div>' :
            appointments.map(a => {
              const t = getTreatment(a.treatmentTypeId);
              return `<div class="history-item">
                <div class="history-dot appt"><i class="fas fa-calendar"></i></div>
                <div class="history-text">
                  <div class="history-title">${t ? t.name : 'علاج'} - جلسة ${a.sessionNum}/${a.totalSessions}</div>
                  <div class="history-date">${formatDate(a.date)} ${a.time}</div>
                </div>
                <span class="status-badge badge-${a.status}">${statusLabel(a.status)}</span>
              </div>`;
            }).join('')}
        </div>
        <div id="tab-invoices" class="profile-section">
          ${invoices.length === 0 ? '<div class="empty-state-sm"><i class="fas fa-file-invoice"></i><p>لا توجد فواتير</p></div>' :
            invoices.map(i => `
              <div class="history-item">
                <div class="history-dot inv"><i class="fas fa-file-invoice"></i></div>
                <div class="history-text">
                  <div class="history-title">${i.id} - ${i.totalAmount} ريال</div>
                  <div class="history-date">${formatDate(i.date)}</div>
                </div>
                <span class="status-badge badge-${i.status === 'paid' ? 'paid' : i.status === 'partial' ? 'partial' : 'unpaid'}">${i.status === 'paid' ? 'مسدد' : i.status === 'partial' ? 'جزئي' : 'غير مسدد'}</span>
              </div>`).join('')}
        </div>
      </div>
    </div>`;

  document.getElementById('viewPatientBody').innerHTML = body;
  openModal('modalViewPatient');
}

function switchProfileTab(btn, tabId) {
  document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.profile-section').forEach(s => s.classList.remove('active'));
  btn.classList.add('active');
  const section = document.getElementById(tabId);
  if (section) section.classList.add('active');
}

function buildPatientHistory(patientId) {
  const diagnoses = AppData.diagnoses.filter(d => d.patientId === patientId);
  const appointments = AppData.appointments.filter(a => a.patientId === patientId);
  const invoices = AppData.invoices.filter(i => i.patientId === patientId);

  const all = [
    ...diagnoses.map(d => ({ type: 'diag', date: d.date, data: d })),
    ...appointments.map(a => ({ type: 'appt', date: a.date, data: a })),
    ...invoices.map(i => ({ type: 'inv', date: i.date, data: i })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  if (all.length === 0) {
    return '<div class="empty-state-sm"><i class="fas fa-history"></i><p>لا يوجد سجل طبي لهذا المريض</p></div>';
  }

  return all.map(item => {
    if (item.type === 'diag') {
      return `<div class="history-item">
        <div class="history-dot diag"><i class="fas fa-stethoscope"></i></div>
        <div class="history-text">
          <div class="history-title">تشخيص - ${item.data.id}</div>
          <div class="history-date">${formatDate(item.date)}</div>
          <div style="font-size:12px;color:var(--text-secondary)">${item.data.teeth.length} أسنان متضررة</div>
        </div>
      </div>`;
    } else if (item.type === 'appt') {
      const t = getTreatment(item.data.treatmentTypeId);
      return `<div class="history-item">
        <div class="history-dot appt"><i class="fas fa-calendar"></i></div>
        <div class="history-text">
          <div class="history-title">${t ? t.name : 'موعد'}</div>
          <div class="history-date">${formatDate(item.date)} ${item.data.time}</div>
        </div>
        <span class="status-badge badge-${item.data.status}">${statusLabel(item.data.status)}</span>
      </div>`;
    } else {
      return `<div class="history-item">
        <div class="history-dot inv"><i class="fas fa-file-invoice"></i></div>
        <div class="history-text">
          <div class="history-title">فاتورة ${item.data.id} - ${item.data.totalAmount} ريال</div>
          <div class="history-date">${formatDate(item.date)}</div>
        </div>
      </div>`;
    }
  }).join('');
}

// ============ DIAGNOSIS ============

function renderDiagnosis() {
  filterDiagnosis();
  document.getElementById('badgeDiagnosis').textContent = AppData.diagnoses.length;
}

function renderDiagnosisTable(diagnoses) {
  const tbody = document.getElementById('diagnosisTbody');
  if (diagnoses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row"><i class="fas fa-clipboard"></i><br>لا توجد تشخيصات</td></tr>';
    return;
  }
  tbody.innerHTML = diagnoses.map(d => {
    const patient = getPatient(d.patientId);
    const inflammedTeeth = d.teeth.filter(t => t.condition !== 'healthy').map(t => t.toothNum).join(', ');
    const primaryConditions = [...new Set(d.teeth.filter(t => t.condition !== 'healthy').map(t => getConditionName(t.condition)))].join(' / ');
    return `<tr>
      <td><strong class="text-primary">${d.id}</strong></td>
      <td><div style="font-weight:600">${patient ? patient.name : 'غير محدد'}</div><small class="text-muted">${patient ? patient.phone : ''}</small></td>
      <td>${formatDate(d.date)}</td>
      <td>
        <div style="font-size:13px">${inflammedTeeth || 'لا يوجد'}</div>
      </td>
      <td>${primaryConditions || '-'}</td>
      <td><span class="status-badge badge-${d.status}">${d.status === 'pending' ? 'معلق' : d.status === 'treated' ? 'تحت العلاج' : 'مكتمل'}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn-icon view" onclick="openViewDiagnosis('${d.id}')" title="عرض"><i class="fas fa-eye"></i></button>
          <button class="btn-icon success" onclick="bookFromDiagnosis('${d.id}')" title="حجز موعد"><i class="fas fa-calendar-plus"></i></button>
          <button class="btn-icon delete" onclick="deleteDiagnosis('${d.id}')" title="حذف"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function filterDiagnosis() {
  const search = document.getElementById('searchDiagnosis').value.toLowerCase();
  const status = document.getElementById('filterDiagStatus').value;
  const filtered = AppData.diagnoses.filter(d => {
    const patient = getPatient(d.patientId);
    const matchSearch = d.id.toLowerCase().includes(search) ||
      (patient && patient.name.toLowerCase().includes(search));
    const matchStatus = !status || d.status === status;
    return matchSearch && matchStatus;
  });
  renderDiagnosisTable(filtered);
}

function openNewDiagnosisModal(patientId = null) {
  selectedTeeth = {};
  populatePatientSelect('diagPatientSelect');
  document.getElementById('diagDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('diagNotes').value = '';
  document.querySelector('input[name="xray"][value="no"]').checked = true;
  document.getElementById('selectedTeethList').innerHTML = '<p class="empty-hint">انقر على الأسنان في الرسم للتحديد</p>';
  document.getElementById('toothDetailPanel').style.display = 'none';
  document.getElementById('diagPatientInfo').style.display = 'none';

  buildDentalChart();

  if (patientId) {
    document.getElementById('diagPatientSelect').value = patientId;
    onDiagPatientChange();
  }

  openModal('modalNewDiagnosis');
}

function onDiagPatientChange() {
  const patientId = document.getElementById('diagPatientSelect').value;
  const infoBox = document.getElementById('diagPatientInfo');
  if (!patientId) { infoBox.style.display = 'none'; return; }
  const patient = getPatient(patientId);
  if (!patient) { infoBox.style.display = 'none'; return; }
  infoBox.style.display = 'block';
  infoBox.innerHTML = `
    <div class="patient-info-row"><i class="fas fa-user"></i> ${patient.name}</div>
    <div class="patient-info-row"><i class="fas fa-birthday-cake"></i> ${patient.age} سنة - ${patient.gender}</div>
    <div class="patient-info-row"><i class="fas fa-phone"></i> <span dir="ltr">${patient.phone}</span></div>
    ${patient.allergies ? `<div class="patient-info-row" style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> حساسية: ${patient.allergies}</div>` : ''}
    ${patient.bloodType ? `<div class="patient-info-row"><i class="fas fa-tint"></i> ${patient.bloodType}</div>` : ''}
  `;
}

function buildDentalChart() {
  const chart = document.getElementById('dentalChart');
  if (!chart) return;

  const upperRight = [18,17,16,15,14,13,12,11];
  const upperLeft  = [21,22,23,24,25,26,27,28];
  const lowerRight = [48,47,46,45,44,43,42,41];
  const lowerLeft  = [31,32,33,34,35,36,37,38];

  function toothIcons(num) {
    const molars = [16,17,18,26,27,28,36,37,38,46,47,48];
    const premolars = [14,15,24,25,34,35,44,45];
    if (molars.includes(num)) return '⬛';
    if (premolars.includes(num)) return '⬜';
    return '▩';
  }

  function makeRow(teeth, isLower) {
    return `<div class="tooth-row">
      ${teeth.slice(0,4).map(n => `<div class="tooth ${isLower ? 'lower' : ''}" data-tooth="${n}" onclick="selectTooth(${n})" title="السن ${n}">
        <span class="tooth-icon">${toothIcons(n)}</span>
        <span class="tooth-num">${n}</span>
      </div>`).join('')}
      <div class="tooth-divider"></div>
      ${teeth.slice(4).map(n => `<div class="tooth ${isLower ? 'lower' : ''}" data-tooth="${n}" onclick="selectTooth(${n})" title="السن ${n}">
        <span class="tooth-icon">${toothIcons(n)}</span>
        <span class="tooth-num">${n}</span>
      </div>`).join('')}
    </div>`;
  }

  chart.innerHTML = `
    ${makeRow([...upperRight, ...upperLeft], false)}
    <div style="height:8px;border-right:2px dashed #e0e0e0;margin:4px auto;width:1px;height:20px"></div>
    ${makeRow([...lowerRight, ...lowerLeft], true)}
  `;
}

function selectTooth(toothNum) {
  currentToothNum = toothNum;
  const panel = document.getElementById('toothDetailPanel');
  panel.style.display = 'block';
  document.getElementById('selectedToothNum').textContent = toothNum;

  const existing = selectedTeeth[toothNum];
  document.getElementById('toothConditionSelect').value = existing ? existing.condition : 'healthy';
  document.getElementById('toothNoteInput').value = existing ? (existing.note || '') : '';

  document.querySelectorAll('.surface-btn').forEach(btn => {
    const surface = btn.dataset.surface;
    btn.classList.toggle('active', existing && existing.surfaces && existing.surfaces.includes(surface));
  });

  document.querySelectorAll('.tooth').forEach(el => el.classList.remove('selected'));
  const toothEl = document.querySelector(`.tooth[data-tooth="${toothNum}"]`);
  if (toothEl) toothEl.classList.add('selected');
}

function toggleSurface(surface) {
  const btn = document.querySelector(`.surface-btn[data-surface="${surface}"]`);
  btn.classList.toggle('active');
  updateSelectedTooth();
}

function updateSelectedTooth() {
  if (!currentToothNum) return;
  const condition = document.getElementById('toothConditionSelect').value;
  const note = document.getElementById('toothNoteInput').value;
  const activeSurfaces = [...document.querySelectorAll('.surface-btn.active')].map(b => b.dataset.surface);

  if (!selectedTeeth[currentToothNum]) selectedTeeth[currentToothNum] = {};
  selectedTeeth[currentToothNum] = { toothNum: currentToothNum, condition, surfaces: activeSurfaces, note };

  const toothEl = document.querySelector(`.tooth[data-tooth="${currentToothNum}"]`);
  if (toothEl) toothEl.setAttribute('data-condition', condition);
}

function confirmToothSelection() {
  updateSelectedTooth();
  renderSelectedTeeth();
  document.getElementById('toothDetailPanel').style.display = 'none';
  document.querySelectorAll('.tooth').forEach(el => el.classList.remove('selected'));
  currentToothNum = null;
}

function renderSelectedTeeth() {
  const list = document.getElementById('selectedTeethList');
  const affected = Object.values(selectedTeeth).filter(t => t.condition !== 'healthy');
  if (affected.length === 0) {
    list.innerHTML = '<p class="empty-hint">انقر على الأسنان في الرسم للتحديد</p>';
    return;
  }
  list.innerHTML = affected.map(t => `
    <div class="selected-tooth-item">
      <div>
        <div class="tooth-badge"><i class="fas fa-tooth"></i> السن ${t.toothNum}</div>
        <div class="selected-tooth-info">${getConditionName(t.condition)}${t.surfaces && t.surfaces.length ? ' - ' + t.surfaces.join(', ') : ''}</div>
        ${t.note ? `<div class="selected-tooth-info" style="font-style:italic">${t.note}</div>` : ''}
      </div>
      <button class="selected-tooth-remove" onclick="removeTooth(${t.toothNum})"><i class="fas fa-times"></i></button>
    </div>`).join('');
}

function removeTooth(toothNum) {
  selectedTeeth[toothNum] = { ...selectedTeeth[toothNum], condition: 'healthy', surfaces: [], note: '' };
  const toothEl = document.querySelector(`.tooth[data-tooth="${toothNum}"]`);
  if (toothEl) toothEl.setAttribute('data-condition', 'healthy');
  renderSelectedTeeth();
}

function saveDiagnosis() {
  const patientId = document.getElementById('diagPatientSelect').value;
  const date = document.getElementById('diagDate').value;
  const generalNotes = document.getElementById('diagNotes').value.trim();
  const xrayRequired = document.querySelector('input[name="xray"]:checked').value === 'yes';

  if (!patientId) { showToast('يرجى اختيار المريض', 'error'); return; }
  if (!date) { showToast('يرجى تحديد تاريخ التشخيص', 'error'); return; }

  const teethList = Object.values(selectedTeeth);
  if (teethList.length === 0) { showToast('يرجى تحديد حالة سن واحد على الأقل', 'error'); return; }

  const id = 'DX' + String(AppData.idCounters.diagnosis++).padStart(4, '0');
  const diagnosis = {
    id, patientId, date, teeth: teethList, generalNotes,
    xrayRequired, status: 'pending',
    createdAt: new Date().toISOString()
  };

  AppData.diagnoses.push(diagnosis);
  saveData();
  closeModal('modalNewDiagnosis');
  showToast(`تم حفظ التشخيص ${id} بنجاح`, 'success');
  if (currentPage === 'diagnosis') renderDiagnosis();
  if (currentPage === 'dashboard') renderDashboard();
  updateBadges();
  selectedTeeth = {};
}

function openViewDiagnosis(diagId) {
  currentDiagnosisId = diagId;
  const diag = AppData.diagnoses.find(d => d.id === diagId);
  if (!diag) return;
  const patient = getPatient(diag.patientId);

  document.getElementById('viewDiagTitle').innerHTML = `<i class="fas fa-clipboard-list"></i> تشخيص ${diagId}`;
  document.getElementById('bookFromDiagBtn').onclick = () => bookFromDiagnosis(diagId);

  const affectedTeeth = diag.teeth.filter(t => t.condition !== 'healthy');
  const conditionColors = {
    inflamed: '#f44336', decayed: '#795548', filled: '#2196f3',
    crown: '#ffc107', extracted: '#9e9e9e', needsTreatment: '#ff9800', healthy: '#4caf50'
  };

  const body = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
      <div class="appt-view-item">
        <div class="appt-view-label">المريض</div>
        <div class="appt-view-value">${patient ? patient.name : 'غير محدد'}</div>
      </div>
      <div class="appt-view-item">
        <div class="appt-view-label">تاريخ التشخيص</div>
        <div class="appt-view-value">${formatDate(diag.date)}</div>
      </div>
      <div class="appt-view-item">
        <div class="appt-view-label">حالة التشخيص</div>
        <div class="appt-view-value"><span class="status-badge badge-${diag.status}">${diag.status === 'pending' ? 'معلق' : diag.status === 'treated' ? 'تحت العلاج' : 'مكتمل'}</span></div>
      </div>
      <div class="appt-view-item">
        <div class="appt-view-label">أشعة مطلوبة</div>
        <div class="appt-view-value">${diag.xrayRequired ? '<span style="color:var(--danger)">نعم</span>' : 'لا'}</div>
      </div>
    </div>

    ${diag.generalNotes ? `<div style="background:#f8fafc;border-radius:8px;padding:14px;margin-bottom:16px;font-size:14px"><strong>الملاحظات:</strong> ${diag.generalNotes}</div>` : ''}

    <h4 style="margin-bottom:12px;font-size:15px"><i class="fas fa-tooth" style="color:var(--primary);margin-left:8px"></i>الأسنان المتضررة (${affectedTeeth.length})</h4>
    ${affectedTeeth.length === 0 ?
      '<p style="color:var(--text-secondary);text-align:center;padding:20px">لا توجد أسنان متضررة محددة</p>' :
      `<div class="diag-teeth-list">${affectedTeeth.map(t => `
        <div class="diag-tooth-row">
          <div class="diag-tooth-num">${t.toothNum}</div>
          <div style="width:12px;height:12px;border-radius:50%;background:${conditionColors[t.condition] || '#ccc'};margin-left:8px"></div>
          <div class="diag-tooth-info">
            <div class="diag-tooth-condition" style="color:${conditionColors[t.condition] || '#666'}">${getConditionName(t.condition)}</div>
            ${t.surfaces && t.surfaces.length ? `<div class="diag-tooth-surfaces"><i class="fas fa-map-marker-alt"></i> الموقع: ${t.surfaces.join(', ')}</div>` : ''}
            ${t.note ? `<div class="diag-tooth-note">${t.note}</div>` : ''}
          </div>
        </div>`).join('')}</div>`
    }
  `;

  document.getElementById('viewDiagBody').innerHTML = body;
  openModal('modalViewDiagnosis');
}

function bookFromDiagnosis(diagId) {
  closeModal('modalViewDiagnosis');
  closeModal('modalViewPatient');
  const diag = AppData.diagnoses.find(d => d.id === diagId);
  if (diag) {
    openNewAppointmentModal(diag.patientId, diagId);
  }
}

function deleteDiagnosis(id) {
  showConfirm('حذف التشخيص', `هل أنت متأكد من حذف التشخيص ${id}؟`, () => {
    AppData.diagnoses = AppData.diagnoses.filter(d => d.id !== id);
    saveData();
    showToast('تم حذف التشخيص', 'success');
    renderDiagnosis();
    updateBadges();
  });
}

// ============ APPOINTMENTS ============

function renderAppointments() {
  filterAppointments();
  document.getElementById('badgeAppointments').textContent = AppData.appointments.length;
}

function renderAppointmentsTable(appointments) {
  const tbody = document.getElementById('appointmentsTbody');
  if (appointments.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-row"><i class="fas fa-calendar"></i><br>لا توجد مواعيد</td></tr>';
    return;
  }
  tbody.innerHTML = appointments.map(a => {
    const patient = getPatient(a.patientId);
    const treatment = getTreatment(a.treatmentTypeId);
    const teeth = (a.selectedTeeth || []).join(', ');
    return `<tr>
      <td><strong class="text-primary">${a.id}</strong></td>
      <td><div style="font-weight:600">${patient ? patient.name : 'غير محدد'}</div></td>
      <td>${treatment ? treatment.name : '-'}</td>
      <td>${teeth || '-'}</td>
      <td>${formatDate(a.date)}<br><small class="text-muted">${a.time}</small></td>
      <td><span style="font-weight:700">${a.sessionNum}</span>/<span class="text-muted">${a.totalSessions}</span></td>
      <td><span class="status-badge badge-${a.status}">${statusLabel(a.status)}</span></td>
      <td><strong>${(treatment ? treatment.cost / treatment.sessions : 0).toLocaleString()}</strong> ريال</td>
      <td>
        <div class="table-actions">
          <button class="btn-icon view" onclick="openViewAppointment('${a.id}')" title="عرض"><i class="fas fa-eye"></i></button>
          ${a.status === 'scheduled' ? `
          <button class="btn-icon success" onclick="completeAppointment('${a.id}')" title="اكتمال"><i class="fas fa-check"></i></button>
          <button class="btn-icon delete" onclick="cancelAppointment('${a.id}')" title="إلغاء"><i class="fas fa-ban"></i></button>
          ` : ''}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function filterAppointments() {
  const search = document.getElementById('searchAppointments').value.toLowerCase();
  const date = document.getElementById('filterApptDate').value;
  const status = document.getElementById('filterApptStatus').value;
  const filtered = AppData.appointments.filter(a => {
    const patient = getPatient(a.patientId);
    const treatment = getTreatment(a.treatmentTypeId);
    const matchSearch = a.id.toLowerCase().includes(search) ||
      (patient && patient.name.toLowerCase().includes(search)) ||
      (treatment && treatment.name.toLowerCase().includes(search));
    const matchDate = !date || a.date === date;
    const matchStatus = !status || a.status === status;
    return matchSearch && matchDate && matchStatus;
  }).sort((a,b) => (b.date+b.time).localeCompare(a.date+a.time));
  renderAppointmentsTable(filtered);
}

function openNewAppointmentModal(prePatientId = null, preDiagId = null) {
  populatePatientSelect('apptPatientSelect');
  populateDoctorSelect('apptDoctor');
  populateTreatmentSelect('apptTreatmentType');
  document.getElementById('apptDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('apptTime').value = '09:00';
  document.getElementById('apptNotes').value = '';
  document.getElementById('sessionInfoBox').style.display = 'none';
  document.getElementById('apptNoDiagWarning').style.display = 'none';
  document.getElementById('apptDiagnosisSelect').innerHTML = '<option value="">-- اختر التشخيص --</option>';
  document.getElementById('apptTeethList').innerHTML = '';

  if (prePatientId) {
    document.getElementById('apptPatientSelect').value = prePatientId;
    onApptPatientChange();
    if (preDiagId) {
      setTimeout(() => {
        document.getElementById('apptDiagnosisSelect').value = preDiagId;
        onApptDiagnosisChange();
      }, 50);
    }
  }
  openModal('modalNewAppointment');
}

function onApptPatientChange() {
  const patientId = document.getElementById('apptPatientSelect').value;
  const diagSelect = document.getElementById('apptDiagnosisSelect');
  const warning = document.getElementById('apptNoDiagWarning');

  diagSelect.innerHTML = '<option value="">-- اختر التشخيص --</option>';
  document.getElementById('apptTeethList').innerHTML = '';
  document.getElementById('sessionInfoBox').style.display = 'none';

  if (!patientId) return;

  const patientDiags = AppData.diagnoses.filter(d => d.patientId === patientId);
  if (patientDiags.length === 0) {
    warning.style.display = 'flex';
  } else {
    warning.style.display = 'none';
    patientDiags.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id;
      const affected = d.teeth.filter(t => t.condition !== 'healthy').length;
      opt.textContent = `${d.id} - ${formatDate(d.date)} (${affected} أسنان)`;
      diagSelect.appendChild(opt);
    });
  }
}

function onApptDiagnosisChange() {
  const diagId = document.getElementById('apptDiagnosisSelect').value;
  const teethContainer = document.getElementById('apptTeethList');

  if (!diagId) { teethContainer.innerHTML = ''; return; }

  const diag = AppData.diagnoses.find(d => d.id === diagId);
  if (!diag) return;

  const affectedTeeth = diag.teeth.filter(t => t.condition !== 'healthy');
  if (affectedTeeth.length === 0) {
    teethContainer.innerHTML = '<span style="color:var(--text-secondary);font-size:13px">لا توجد أسنان متضررة في هذا التشخيص</span>';
    return;
  }

  teethContainer.innerHTML = affectedTeeth.map(t => `
    <div class="tooth-chip ${t.condition}" data-tooth="${t.toothNum}" onclick="this.classList.toggle('selected')">
      <i class="fas fa-tooth"></i> ${t.toothNum}
      <small>${getConditionName(t.condition)}</small>
    </div>`).join('');
}

function onTreatmentTypeChange() {
  const treatId = document.getElementById('apptTreatmentType').value;
  const infoBox = document.getElementById('sessionInfoBox');

  if (!treatId) { infoBox.style.display = 'none'; return; }

  const treatment = getTreatment(treatId);
  if (!treatment) { infoBox.style.display = 'none'; return; }

  // Check existing sessions for this patient + treatment
  const patientId = document.getElementById('apptPatientSelect').value;
  const existingSessions = patientId ? AppData.appointments.filter(a =>
    a.patientId === patientId && a.treatmentTypeId === treatId && a.status !== 'cancelled'
  ).length : 0;

  const currentSession = existingSessions + 1;

  document.getElementById('sessionTotal').textContent = treatment.sessions;
  document.getElementById('sessionDuration').textContent = treatment.duration + ' دقيقة';
  document.getElementById('sessionCost').textContent = treatment.cost.toLocaleString() + ' ريال';
  document.getElementById('sessionCurrent').textContent = `${currentSession} / ${treatment.sessions}`;
  infoBox.style.display = 'block';
}

function saveNewAppointment() {
  const patientId = document.getElementById('apptPatientSelect').value;
  const diagnosisId = document.getElementById('apptDiagnosisSelect').value;
  const treatmentTypeId = document.getElementById('apptTreatmentType').value;
  const doctorId = document.getElementById('apptDoctor').value;
  const date = document.getElementById('apptDate').value;
  const time = document.getElementById('apptTime').value;
  const notes = document.getElementById('apptNotes').value.trim();

  if (!patientId) { showToast('يرجى اختيار المريض', 'error'); return; }
  if (!diagnosisId) { showToast('يجب اختيار التشخيص قبل حجز الموعد. أنشئ تشخيصاً أولاً.', 'error'); return; }
  if (!treatmentTypeId) { showToast('يرجى اختيار نوع العلاج', 'error'); return; }
  if (!date) { showToast('يرجى تحديد تاريخ الموعد', 'error'); return; }
  if (!time) { showToast('يرجى تحديد وقت الموعد', 'error'); return; }

  const treatment = getTreatment(treatmentTypeId);

  const existingSessions = AppData.appointments.filter(a =>
    a.patientId === patientId && a.treatmentTypeId === treatmentTypeId && a.status !== 'cancelled'
  ).length;

  const sessionNum = existingSessions + 1;
  const totalSessions = treatment ? treatment.sessions : 1;

  const selectedChips = [...document.querySelectorAll('.tooth-chip.selected')].map(c => c.dataset.tooth);

  const id = 'AP' + String(AppData.idCounters.appointment++).padStart(4, '0');
  const appointment = {
    id, patientId, diagnosisId, treatmentTypeId, doctorId,
    date, time, notes, status: 'scheduled',
    sessionNum, totalSessions, selectedTeeth: selectedChips,
    createdAt: new Date().toISOString()
  };

  AppData.appointments.push(appointment);

  // Update diagnosis status
  const diag = AppData.diagnoses.find(d => d.id === diagnosisId);
  if (diag && diag.status === 'pending') {
    diag.status = 'treated';
  }

  saveData();
  closeModal('modalNewAppointment');
  showToast(`تم حجز الموعد ${id} - جلسة ${sessionNum} من ${totalSessions}`, 'success');
  if (currentPage === 'appointments') renderAppointments();
  if (currentPage === 'dashboard') renderDashboard();
  if (currentPage === 'diagnosis') renderDiagnosis();
  updateBadges();
}

function openViewAppointment(apptId) {
  const appt = AppData.appointments.find(a => a.id === apptId);
  if (!appt) return;
  const patient = getPatient(appt.patientId);
  const treatment = getTreatment(appt.treatmentTypeId);
  const doctor = AppData.doctors.find(d => d.id === appt.doctorId);
  const diag = AppData.diagnoses.find(d => d.id === appt.diagnosisId);

  document.getElementById('viewApptTitle').innerHTML = `<i class="fas fa-calendar"></i> موعد ${apptId}`;

  const totalSessions = appt.totalSessions || 1;
  const dotsHtml = Array.from({length: totalSessions}, (_, i) => {
    const num = i + 1;
    const cls = num < appt.sessionNum ? 'done' : num === appt.sessionNum ? 'current' : 'pending';
    return `<div class="session-dot ${cls}" title="جلسة ${num}">${cls === 'done' ? '<i class="fas fa-check"></i>' : num}</div>`;
  }).join('');

  const body = `
    <div class="appt-view-grid">
      <div class="appt-view-item"><div class="appt-view-label">المريض</div><div class="appt-view-value">${patient ? patient.name : '-'}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">نوع العلاج</div><div class="appt-view-value">${treatment ? treatment.name : '-'}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">التاريخ</div><div class="appt-view-value">${formatDate(appt.date)}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">الوقت</div><div class="appt-view-value">${appt.time}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">الطبيب</div><div class="appt-view-value">${doctor ? doctor.name : 'غير محدد'}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">التشخيص</div><div class="appt-view-value">${diag ? diag.id : '-'}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">الأسنان</div><div class="appt-view-value">${(appt.selectedTeeth || []).join(', ') || 'غير محدد'}</div></div>
      <div class="appt-view-item"><div class="appt-view-label">الحالة</div><div class="appt-view-value"><span class="status-badge badge-${appt.status}">${statusLabel(appt.status)}</span></div></div>
    </div>
    ${appt.notes ? `<div style="background:#f8fafc;border-radius:8px;padding:14px;margin-bottom:16px;font-size:14px"><strong>الملاحظات:</strong> ${appt.notes}</div>` : ''}
    <div class="session-progress">
      <div class="session-progress-title"><i class="fas fa-tasks"></i> تقدم الجلسات - ${appt.sessionNum} من ${totalSessions}</div>
      <div class="session-dots">${dotsHtml}</div>
    </div>
    ${treatment ? `<div style="background:var(--primary-light);border-radius:8px;padding:14px;margin-top:16px">
      <strong>التكلفة:</strong> ${(treatment.cost / treatment.sessions).toFixed(0)} ريال لهذه الجلسة
      | <strong>الإجمالي:</strong> ${treatment.cost.toLocaleString()} ريال
    </div>` : ''}
  `;

  document.getElementById('viewApptBody').innerHTML = body;
  document.getElementById('cancelApptBtn').style.display = appt.status === 'scheduled' ? 'flex' : 'none';
  document.getElementById('completeApptBtn').style.display = appt.status === 'scheduled' ? 'flex' : 'none';
  document.getElementById('cancelApptBtn').onclick = () => { closeModal('modalViewAppointment'); cancelAppointment(apptId); };
  document.getElementById('completeApptBtn').onclick = () => { closeModal('modalViewAppointment'); completeAppointment(apptId); };

  openModal('modalViewAppointment');
}

function completeAppointment(apptId) {
  const appt = AppData.appointments.find(a => a.id === apptId);
  if (!appt) return;
  appt.status = 'completed';
  appt.completedAt = new Date().toISOString();

  // Check if all sessions completed
  const allSessions = AppData.appointments.filter(a =>
    a.patientId === appt.patientId && a.treatmentTypeId === appt.treatmentTypeId && a.status !== 'cancelled'
  );
  const completed = allSessions.filter(a => a.status === 'completed').length;
  if (completed >= appt.totalSessions) {
    const diag = AppData.diagnoses.find(d => d.id === appt.diagnosisId);
    if (diag) diag.status = 'completed';
  }

  saveData();
  showToast('تم تأكيد اكتمال الجلسة', 'success');
  if (currentPage === 'appointments') renderAppointments();
  if (currentPage === 'dashboard') renderDashboard();
  updateBadges();
}

function cancelAppointment(apptId) {
  showConfirm('إلغاء الموعد', 'هل أنت متأكد من إلغاء هذا الموعد؟', () => {
    const appt = AppData.appointments.find(a => a.id === apptId);
    if (appt) {
      appt.status = 'cancelled';
      saveData();
      showToast('تم إلغاء الموعد', 'warning');
      if (currentPage === 'appointments') renderAppointments();
      if (currentPage === 'dashboard') renderDashboard();
      updateBadges();
    }
  });
}

// ============ TREATMENTS ============

function renderTreatments() {
  const list = document.getElementById('treatmentCardsList');
  list.innerHTML = AppData.treatmentTypes.map(t => `
    <div class="treatment-card">
      <div class="treatment-card-header">
        <div class="treatment-card-icon"><i class="fas ${t.icon || 'fa-tooth'}"></i></div>
        <div class="table-actions">
          <button class="btn-icon delete" onclick="deleteTreatment('${t.id}')" title="حذف"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <div class="treatment-card-name">${t.name}</div>
      <div class="treatment-card-desc">${t.desc || ''}</div>
      <div class="treatment-card-stats">
        <div class="tc-stat">
          <div class="tc-stat-value">${t.sessions}</div>
          <div class="tc-stat-label">جلسات</div>
        </div>
        <div class="tc-stat">
          <div class="tc-stat-value">${t.duration}</div>
          <div class="tc-stat-label">دقيقة</div>
        </div>
        <div class="tc-stat">
          <div class="tc-stat-value">${t.cost.toLocaleString()}</div>
          <div class="tc-stat-label">ريال</div>
        </div>
      </div>
    </div>`).join('');
}

function saveNewTreatment() {
  const name = document.getElementById('treatName').value.trim();
  const sessions = parseInt(document.getElementById('treatSessions').value);
  const duration = parseInt(document.getElementById('treatDuration').value);
  const cost = parseFloat(document.getElementById('treatCost').value);
  const icon = document.getElementById('treatIcon').value;
  const desc = document.getElementById('treatDesc').value.trim();

  if (!name || !sessions) { showToast('يرجى ملء الحقول الإلزامية', 'error'); return; }

  const id = 'T' + String(AppData.idCounters.treatment++).padStart(2, '0');
  AppData.treatmentTypes.push({ id, name, sessions, duration, cost, icon, desc });
  saveData();
  closeModal('modalNewTreatment');
  document.getElementById('formNewTreatment').reset();
  showToast(`تم إضافة نوع العلاج: ${name}`, 'success');
  renderTreatments();
}

function deleteTreatment(id) {
  showConfirm('حذف العلاج', 'هل أنت متأكد من حذف هذا النوع من العلاجات؟', () => {
    AppData.treatmentTypes = AppData.treatmentTypes.filter(t => t.id !== id);
    saveData();
    showToast('تم حذف نوع العلاج', 'success');
    renderTreatments();
  });
}

// ============ BILLING ============

function renderBilling() {
  const total = AppData.invoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
  const paid = AppData.invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
  document.getElementById('billingTotal').textContent = total.toLocaleString();
  document.getElementById('billingPaid').textContent = paid.toLocaleString();
  document.getElementById('billingUnpaid').textContent = (total - paid).toLocaleString();

  const tbody = document.getElementById('invoicesTbody');
  if (AppData.invoices.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="empty-row"><i class="fas fa-file-invoice"></i><br>لا توجد فواتير</td></tr>';
    return;
  }

  tbody.innerHTML = [...AppData.invoices].sort((a,b) => b.date.localeCompare(a.date)).map(inv => {
    const patient = getPatient(inv.patientId);
    const remaining = inv.totalAmount - inv.paidAmount;
    const statusBadge = inv.paidAmount >= inv.totalAmount ? 'paid' : inv.paidAmount > 0 ? 'partial' : 'unpaid';
    const statusLabel_ = inv.paidAmount >= inv.totalAmount ? 'مسدد' : inv.paidAmount > 0 ? 'جزئي' : 'غير مسدد';
    return `<tr>
      <td><strong class="text-primary">${inv.id}</strong></td>
      <td>${patient ? patient.name : '-'}</td>
      <td>${formatDate(inv.date)}</td>
      <td><small>${(inv.services || []).join(', ')}</small></td>
      <td><strong>${inv.totalAmount.toLocaleString()}</strong></td>
      <td class="text-success"><strong>${inv.paidAmount.toLocaleString()}</strong></td>
      <td class="text-danger">${remaining.toLocaleString()}</td>
      <td><span class="status-badge badge-${statusBadge}">${statusLabel_}</span></td>
      <td>
        <div class="table-actions">
          <button class="btn-icon view" onclick="printInvoice('${inv.id}')" title="طباعة"><i class="fas fa-print"></i></button>
          ${remaining > 0 ? `<button class="btn-icon success" onclick="payInvoice('${inv.id}')" title="تسجيل دفع"><i class="fas fa-dollar-sign"></i></button>` : ''}
          <button class="btn-icon delete" onclick="deleteInvoice('${inv.id}')" title="حذف"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function openNewInvoiceModal() {
  populatePatientSelect('invoicePatient');
  document.getElementById('invoiceDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('invoiceAppointmentsList').innerHTML = '';
  document.getElementById('invoiceDiscount').value = '0';
  document.getElementById('invoicePaid').value = '0';
  document.getElementById('invoiceTotalDisplay').textContent = '0';
  document.getElementById('invoiceNetDisplay').textContent = '0';
  document.getElementById('invoiceNotes').value = '';
  openModal('modalNewInvoice');
}

function loadPatientAppointmentsForInvoice() {
  const patientId = document.getElementById('invoicePatient').value;
  const container = document.getElementById('invoiceAppointmentsList');
  if (!patientId) { container.innerHTML = ''; return; }

  const appts = AppData.appointments.filter(a =>
    a.patientId === patientId && a.status === 'completed'
  );

  if (appts.length === 0) {
    container.innerHTML = '<p style="padding:12px;color:var(--text-secondary);font-size:13px">لا توجد جلسات مكتملة لهذا المريض</p>';
    return;
  }

  container.innerHTML = `
    <table class="invoice-items-table">
      <thead>
        <tr>
          <th>✓</th>
          <th>رقم الموعد</th>
          <th>نوع العلاج</th>
          <th>التاريخ</th>
          <th>الجلسة</th>
          <th>المبلغ</th>
        </tr>
      </thead>
      <tbody>
        ${appts.map(a => {
          const t = getTreatment(a.treatmentTypeId);
          const cost = t ? Math.round(t.cost / t.sessions) : 0;
          return `<tr>
            <td><input type="checkbox" class="inv-appt-check" data-id="${a.id}" data-cost="${cost}" onchange="calcInvoiceTotal()"></td>
            <td>${a.id}</td>
            <td>${t ? t.name : '-'}</td>
            <td>${formatDate(a.date)}</td>
            <td>${a.sessionNum}/${a.totalSessions}</td>
            <td><strong>${cost.toLocaleString()}</strong> ريال</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

function calcInvoiceTotal() {
  const checked = [...document.querySelectorAll('.inv-appt-check:checked')];
  const total = checked.reduce((s, c) => s + parseFloat(c.dataset.cost || 0), 0);
  const discount = parseFloat(document.getElementById('invoiceDiscount').value || 0);
  const net = Math.max(0, total - discount);
  document.getElementById('invoiceTotalDisplay').textContent = total.toLocaleString();
  document.getElementById('invoiceNetDisplay').textContent = net.toLocaleString();
}

function saveNewInvoice() {
  const patientId = document.getElementById('invoicePatient').value;
  const date = document.getElementById('invoiceDate').value;
  const paid = parseFloat(document.getElementById('invoicePaid').value || 0);
  const discount = parseFloat(document.getElementById('invoiceDiscount').value || 0);
  const notes = document.getElementById('invoiceNotes').value.trim();

  if (!patientId) { showToast('يرجى اختيار المريض', 'error'); return; }

  const checked = [...document.querySelectorAll('.inv-appt-check:checked')];
  const total = checked.reduce((s, c) => s + parseFloat(c.dataset.cost || 0), 0);
  const net = Math.max(0, total - discount);
  const services = checked.map(c => {
    const appt = AppData.appointments.find(a => a.id === c.dataset.id);
    const t = appt ? getTreatment(appt.treatmentTypeId) : null;
    return t ? t.name : c.dataset.id;
  });

  const id = 'INV' + String(AppData.idCounters.invoice++).padStart(4, '0');
  const invoice = {
    id, patientId, date, totalAmount: net,
    paidAmount: Math.min(paid, net), discount, services, notes,
    appointmentIds: checked.map(c => c.dataset.id),
    createdAt: new Date().toISOString()
  };

  AppData.invoices.push(invoice);
  saveData();
  closeModal('modalNewInvoice');
  showToast(`تم إنشاء الفاتورة ${id}`, 'success');
  if (currentPage === 'billing') renderBilling();
  if (currentPage === 'dashboard') renderDashboard();
}

function payInvoice(id) {
  const inv = AppData.invoices.find(i => i.id === id);
  if (!inv) return;
  const remaining = inv.totalAmount - inv.paidAmount;
  const amount = prompt(`المبلغ المتبقي: ${remaining} ريال\nأدخل المبلغ المدفوع:`);
  if (!amount) return;
  const paid = parseFloat(amount);
  if (isNaN(paid) || paid <= 0) { showToast('مبلغ غير صالح', 'error'); return; }
  inv.paidAmount = Math.min(inv.paidAmount + paid, inv.totalAmount);
  saveData();
  showToast(`تم تسجيل دفع ${paid.toLocaleString()} ريال`, 'success');
  renderBilling();
}

function deleteInvoice(id) {
  showConfirm('حذف الفاتورة', `هل أنت متأكد من حذف الفاتورة ${id}؟`, () => {
    AppData.invoices = AppData.invoices.filter(i => i.id !== id);
    saveData();
    showToast('تم حذف الفاتورة', 'success');
    renderBilling();
  });
}

function printInvoice(id) {
  const inv = AppData.invoices.find(i => i.id === id);
  if (!inv) return;
  const patient = getPatient(inv.patientId);
  const clinic = AppData.settings;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8">
  <title>فاتورة ${inv.id}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin:0;padding:0;box-sizing:border-box }
    body { font-family:'Cairo',sans-serif;padding:40px;direction:rtl;color:#222 }
    .header { text-align:center;margin-bottom:32px;border-bottom:3px solid #1a73e8;padding-bottom:20px }
    .clinic-name { font-size:28px;font-weight:800;color:#1a73e8 }
    .clinic-info { font-size:14px;color:#666;margin-top:6px }
    .invoice-title { font-size:22px;font-weight:700;margin:20px 0;text-align:center;color:#1a73e8 }
    .info-grid { display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px }
    .info-block label { font-size:12px;color:#888;font-weight:700 }
    .info-block p { font-size:15px;font-weight:600;margin-top:4px }
    table { width:100%;border-collapse:collapse;margin:20px 0 }
    th,td { padding:12px 16px;text-align:right;border:1px solid #e0e0e0 }
    th { background:#f0f6ff;font-weight:700 }
    .total-row { background:#1a73e8;color:white;font-weight:800 }
    .footer { text-align:center;margin-top:40px;font-size:13px;color:#888;border-top:1px solid #eee;padding-top:20px }
    @media print { body{padding:20px} }
  </style>
</head>
<body>
  <div class="header">
    <div class="clinic-name">🦷 ${clinic.clinicName}</div>
    <div class="clinic-info">${clinic.clinicAddress} | ${clinic.clinicPhone}</div>
  </div>
  <div class="invoice-title">فاتورة رقم: ${inv.id}</div>
  <div class="info-grid">
    <div class="info-block"><label>المريض</label><p>${patient ? patient.name : '-'}</p></div>
    <div class="info-block"><label>رقم الهاتف</label><p dir="ltr">${patient ? patient.phone : '-'}</p></div>
    <div class="info-block"><label>تاريخ الفاتورة</label><p>${formatDate(inv.date)}</p></div>
    <div class="info-block"><label>حالة الفاتورة</label><p>${inv.paidAmount >= inv.totalAmount ? 'مسددة' : 'غير مسددة'}</p></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>الخدمة</th><th>المبلغ</th></tr></thead>
    <tbody>
      ${(inv.services || []).map((s, i) => `<tr><td>${i+1}</td><td>${s}</td><td>-</td></tr>`).join('')}
      <tr class="total-row"><td colspan="2">المجموع الكلي</td><td>${inv.totalAmount.toLocaleString()} ريال</td></tr>
      <tr><td colspan="2">المبلغ المدفوع</td><td>${inv.paidAmount.toLocaleString()} ريال</td></tr>
      <tr><td colspan="2">المبلغ المتبقي</td><td>${(inv.totalAmount - inv.paidAmount).toLocaleString()} ريال</td></tr>
    </tbody>
  </table>
  ${inv.notes ? `<p style="margin-top:16px;font-size:14px"><strong>ملاحظات:</strong> ${inv.notes}</p>` : ''}
  <div class="footer">شكراً لثقتكم بعيادتنا | ${clinic.clinicName}</div>
  <script>window.onload = () => window.print();<\/script>
</body></html>`);
  printWindow.document.close();
}

// ============ REPORTS ============

function renderReports() {
  // Treatment distribution
  const treatDist = document.getElementById('treatmentDistChart');
  const treatCounts = {};
  AppData.appointments.forEach(a => {
    const t = getTreatment(a.treatmentTypeId);
    if (t) treatCounts[t.name] = (treatCounts[t.name] || 0) + 1;
  });
  const maxCount = Math.max(...Object.values(treatCounts), 1);
  if (Object.keys(treatCounts).length === 0) {
    treatDist.innerHTML = '<p class="text-muted text-center" style="padding:20px">لا توجد بيانات</p>';
  } else {
    treatDist.innerHTML = Object.entries(treatCounts).sort((a,b) => b[1]-a[1]).map(([name, count]) => `
      <div class="treatment-stat-item">
        <div class="treatment-stat-label"><span>${name}</span><span>${count} جلسة</span></div>
        <div class="treatment-stat-bar"><div class="treatment-stat-fill" style="width:${(count/maxCount*100)}%"></div></div>
      </div>`).join('');
  }

  // Monthly appointments chart (simple bar chart)
  const months = {};
  AppData.appointments.forEach(a => {
    const month = a.date.substring(0, 7);
    months[month] = (months[month] || 0) + 1;
  });
  const monthChart = document.getElementById('monthlyApptChart');
  const sortedMonths = Object.entries(months).sort((a,b) => a[0].localeCompare(b[0])).slice(-6);
  const maxM = Math.max(...sortedMonths.map(m => m[1]), 1);
  if (sortedMonths.length === 0) {
    monthChart.innerHTML = '<p class="text-muted text-center" style="padding:20px">لا توجد بيانات</p>';
  } else {
    monthChart.innerHTML = `<div style="display:flex;align-items:flex-end;gap:8px;height:160px;padding:12px 0">
      ${sortedMonths.map(([month, count]) => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
          <div style="font-size:12px;font-weight:700;color:var(--primary)">${count}</div>
          <div style="width:100%;background:linear-gradient(var(--primary),#64b5f6);border-radius:4px 4px 0 0;height:${(count/maxM*120)}px"></div>
          <div style="font-size:10px;color:var(--text-secondary)">${month.replace('-','/')}</div>
        </div>`).join('')}
    </div>`;
  }

  // Revenue chart
  const revenueMonths = {};
  AppData.invoices.forEach(i => {
    const month = i.date.substring(0, 7);
    revenueMonths[month] = (revenueMonths[month] || 0) + (i.paidAmount || 0);
  });
  const revChart = document.getElementById('revenueChart');
  const sortedRev = Object.entries(revenueMonths).sort((a,b) => a[0].localeCompare(b[0])).slice(-6);
  const maxR = Math.max(...sortedRev.map(m => m[1]), 1);
  if (sortedRev.length === 0) {
    revChart.innerHTML = '<p class="text-muted text-center" style="padding:20px">لا توجد بيانات</p>';
  } else {
    revChart.innerHTML = `<div style="display:flex;align-items:flex-end;gap:8px;height:160px;padding:12px 0">
      ${sortedRev.map(([month, amount]) => `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
          <div style="font-size:10px;font-weight:700;color:var(--success-dark)">${(amount/1000).toFixed(1)}k</div>
          <div style="width:100%;background:linear-gradient(var(--success),#a5d6a7);border-radius:4px 4px 0 0;height:${(amount/maxR*120)}px"></div>
          <div style="font-size:10px;color:var(--text-secondary)">${month.replace('-','/')}</div>
        </div>`).join('')}
    </div>`;
  }
}

// ============ DOCTORS ============

function renderDoctors() {
  const list = document.getElementById('doctorCardsList');
  if (AppData.doctors.length === 0) {
    list.innerHTML = '<div class="empty-state-sm"><i class="fas fa-user-md"></i><p>لا يوجد أطباء مسجلون</p></div>';
    return;
  }
  list.innerHTML = AppData.doctors.map(d => `
    <div class="doctor-card">
      <div class="doctor-avatar"><i class="fas fa-user-md"></i></div>
      <div class="doctor-card-name">${d.name}</div>
      <div class="doctor-specialty">${d.specialty}</div>
      ${d.phone ? `<div class="doctor-phone"><i class="fas fa-phone"></i> <span dir="ltr">${d.phone}</span></div>` : ''}
      <div style="margin-top:16px;display:flex;gap:8px;justify-content:center">
        <button class="btn-sm btn-success" onclick="">
          <i class="fas fa-calendar"></i> الجدول
        </button>
        <button class="btn-icon delete" onclick="deleteDoctor('${d.id}')" title="حذف"><i class="fas fa-trash"></i></button>
      </div>
    </div>`).join('');
}

function saveNewDoctor() {
  const name = document.getElementById('doctorName').value.trim();
  const specialty = document.getElementById('doctorSpecialty').value;
  const phone = document.getElementById('doctorPhone').value.trim();

  if (!name) { showToast('يرجى إدخال اسم الطبيب', 'error'); return; }

  const id = 'D' + String(AppData.idCounters.doctor++).padStart(3, '0');
  AppData.doctors.push({ id, name, specialty, phone });
  saveData();
  closeModal('modalNewDoctor');
  showToast(`تم إضافة الطبيب ${name}`, 'success');
  renderDoctors();
}

function deleteDoctor(id) {
  showConfirm('حذف الطبيب', 'هل أنت متأكد من حذف هذا الطبيب؟', () => {
    AppData.doctors = AppData.doctors.filter(d => d.id !== id);
    saveData();
    showToast('تم حذف الطبيب', 'success');
    renderDoctors();
  });
}

// ============ SETTINGS ============

function renderSettings() {
  document.getElementById('clinicName').value = AppData.settings.clinicName || '';
  document.getElementById('clinicPhone').value = AppData.settings.clinicPhone || '';
  document.getElementById('clinicAddress').value = AppData.settings.clinicAddress || '';
  document.getElementById('settingsUsername').value = AppData.settings.username || '';
  document.getElementById('settingsPassword').value = '';
}

function saveSettings() {
  AppData.settings.clinicName = document.getElementById('clinicName').value.trim();
  AppData.settings.clinicPhone = document.getElementById('clinicPhone').value.trim();
  AppData.settings.clinicAddress = document.getElementById('clinicAddress').value.trim();
  saveData();
  showToast('تم حفظ إعدادات العيادة', 'success');
}

function saveAccountSettings() {
  const username = document.getElementById('settingsUsername').value.trim();
  const password = document.getElementById('settingsPassword').value;
  if (!username) { showToast('يرجى إدخال اسم المستخدم', 'error'); return; }
  AppData.settings.username = username;
  if (password) AppData.settings.password = password;
  saveData();
  showToast('تم حفظ إعدادات الحساب', 'success');
}

function exportData() {
  const json = JSON.stringify(AppData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dental_erp_backup_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('تم تصدير البيانات بنجاح', 'success');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      showConfirm('استيراد البيانات', 'سيتم استبدال جميع البيانات الحالية. هل تريد المتابعة؟', () => {
        AppData = data;
        saveData();
        showToast('تم استيراد البيانات بنجاح', 'success');
        showPage(currentPage);
      });
    } catch(err) {
      showToast('ملف غير صالح', 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function confirmClearData() {
  showConfirm('مسح البيانات', 'سيتم حذف جميع بيانات النظام نهائياً. هل أنت متأكد؟', () => {
    AppData = JSON.parse(JSON.stringify(DEFAULT_DATA));
    saveData();
    showToast('تم مسح جميع البيانات', 'warning');
    showPage('dashboard');
  });
}

// ============ HELPER FUNCTIONS ============

function populatePatientSelect(selectId) {
  const select = document.getElementById(selectId);
  const current = select.value;
  select.innerHTML = '<option value="">-- اختر المريض --</option>';
  [...AppData.patients].sort((a,b) => a.name.localeCompare(b.name, 'ar')).forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.id})`;
    select.appendChild(opt);
  });
  if (current) select.value = current;
}

function populateDoctorSelect(selectId) {
  const select = document.getElementById(selectId);
  select.innerHTML = '<option value="">-- اختر الطبيب --</option>';
  AppData.doctors.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.name} - ${d.specialty}`;
    select.appendChild(opt);
  });
}

function populateTreatmentSelect(selectId) {
  const select = document.getElementById(selectId);
  select.innerHTML = '<option value="">-- اختر نوع العلاج --</option>';
  AppData.treatmentTypes.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = `${t.name} (${t.sessions} جلسات - ${t.cost.toLocaleString()} ريال)`;
    select.appendChild(opt);
  });
}

function getPatient(id) { return AppData.patients.find(p => p.id === id); }
function getTreatment(id) { return AppData.treatmentTypes.find(t => t.id === id); }

function getConditionName(condition) {
  const names = {
    healthy: 'سليم', inflamed: 'ملتهب', decayed: 'تسوس/نخر',
    filled: 'محشو', crown: 'تاج', extracted: 'مخلوع',
    needsTreatment: 'يحتاج علاج'
  };
  return names[condition] || condition;
}

function statusLabel(status) {
  const labels = { scheduled: 'مجدول', completed: 'مكتمل', cancelled: 'ملغي', pending: 'معلق', treated: 'تحت العلاج' };
  return labels[status] || status;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
    return d.toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch(e) { return dateStr; }
}

function updateBadges() {
  document.getElementById('badgePatients').textContent = AppData.patients.length;
  document.getElementById('badgeDiagnosis').textContent = AppData.diagnoses.length;
  document.getElementById('badgeAppointments').textContent = AppData.appointments.length;
  const today = new Date().toISOString().split('T')[0];
  const todayCount = AppData.appointments.filter(a => a.date === today && a.status === 'scheduled').length;
  document.getElementById('todayApptCount').textContent = todayCount;
}

// ============ HELPERS: Patient & Appointment Links ============

function openDiagnosisForPatient(patientId) {
  closeModal('modalViewPatient');
  openNewDiagnosisModal(patientId);
}

function openAppointmentForPatient(patientId) {
  closeModal('modalViewPatient');
  openNewAppointmentModal(patientId);
}

function bookAppointmentFromDiagnosis() {
  if (currentDiagnosisId) {
    bookFromDiagnosis(currentDiagnosisId);
  }
}

// ============ MODAL HELPERS ============

function openModal(id) {
  document.getElementById(id).style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
  document.body.style.overflow = '';
}

// ============ CONFIRM DIALOG ============

function showConfirm(title, message, onConfirm) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  document.getElementById('confirmOkBtn').onclick = () => {
    closeModal('confirmDialog');
    onConfirm();
  };
  openModal('confirmDialog');
}

function confirmClearData() {
  showConfirm('تحذير: مسح جميع البيانات',
    'سيتم حذف جميع بيانات المرضى والمواعيد والتشخيصات والفواتير نهائياً ولا يمكن التراجع! هل أنت متأكد؟',
    () => {
      const settings = AppData.settings;
      AppData = JSON.parse(JSON.stringify(DEFAULT_DATA));
      AppData.settings = settings;
      saveData();
      showToast('تم مسح جميع البيانات', 'warning');
      showPage('dashboard');
    }
  );
}

// ============ TOAST NOTIFICATION ============

let toastTimer;
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const icons = { success: 'fas fa-check-circle', error: 'fas fa-exclamation-circle', warning: 'fas fa-exclamation-triangle' };
  toast.className = `toast ${type}`;
  document.getElementById('toastIcon').className = icons[type] || icons.success;
  document.getElementById('toastMsg').textContent = message;
  toast.style.display = 'flex';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3500);
}

// ============ KEYBOARD SHORTCUTS ============

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay').forEach(m => {
      if (m.style.display !== 'none') closeModal(m.id);
    });
  }
});

// ============ SAMPLE DATA LOADER ============

function loadSampleData() {
  if (AppData.patients.length > 0) return;

  const samplePatients = [
    { name: 'محمد علي أحمد', phone: '0501234567', age: 35, gender: 'ذكر', bloodType: 'A+', allergies: 'لا يوجد', medHistory: 'ضغط دم', email: '', address: 'الرياض' },
    { name: 'فاطمة حسن المطيري', phone: '0551234567', age: 28, gender: 'أنثى', bloodType: 'O+', allergies: 'بنسلين', medHistory: '', email: '', address: 'جدة' },
    { name: 'خالد سعد الغامدي', phone: '0561234567', age: 45, gender: 'ذكر', bloodType: 'B+', allergies: 'لا يوجد', medHistory: 'سكري', email: '', address: 'الدمام' },
    { name: 'نورة عبدالله القرني', phone: '0571234567', age: 22, gender: 'أنثى', bloodType: 'AB+', allergies: 'لا يوجد', medHistory: '', email: '', address: 'الرياض' },
    { name: 'عبدالرحمن يوسف الشهري', phone: '0581234567', age: 52, gender: 'ذكر', bloodType: 'O-', allergies: 'إيبوبروفين', medHistory: 'قلب', email: '', address: 'مكة المكرمة' },
  ];

  samplePatients.forEach(p => {
    const id = 'P' + String(AppData.idCounters.patient++).padStart(4, '0');
    AppData.patients.push({ id, ...p, createdAt: new Date().toISOString().split('T')[0] });
  });

  // Sample diagnoses
  const diagData = [
    { patientIdx: 0, teeth: [{ toothNum: 16, condition: 'inflamed', surfaces: ['occlusal', 'buccal'], note: 'ألم حاد' }, { toothNum: 17, condition: 'decayed', surfaces: ['mesial'], note: 'تسوس متقدم' }], notes: 'يشكو من ألم شديد في الضرس', status: 'pending' },
    { patientIdx: 1, teeth: [{ toothNum: 21, condition: 'needsTreatment', surfaces: ['buccal'], note: 'تغير لون' }, { toothNum: 22, condition: 'filled', surfaces: [], note: 'حشو قديم' }], notes: 'مراجعة دورية', status: 'treated' },
    { patientIdx: 2, teeth: [{ toothNum: 36, condition: 'inflamed', surfaces: ['mesial', 'distal', 'occlusal'], note: 'التهاب متقدم مع تورم' }], notes: 'يحتاج علاج عصب عاجل', status: 'treated' },
  ];

  diagData.forEach(d => {
    const patientId = AppData.patients[d.patientIdx].id;
    const id = 'DX' + String(AppData.idCounters.diagnosis++).padStart(4, '0');
    AppData.diagnoses.push({
      id, patientId,
      date: new Date(Date.now() - Math.random() * 30 * 86400000).toISOString().split('T')[0],
      teeth: d.teeth, generalNotes: d.notes, xrayRequired: Math.random() > 0.5,
      status: d.status, createdAt: new Date().toISOString()
    });
  });

  saveData();
}

// ============ AUTO-INIT ============

// Initialize sample data on first run
loadSampleData();
