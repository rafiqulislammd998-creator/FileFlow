// ==============================================
// SUPABASE CONFIGURATION
// ==============================================
// IMPORTANT: Replace these with your actual Supabase credentials
// Get these from your Supabase project dashboard > Settings > API
const SUPABASE_URL = 'https://rrqribkbvqgxpkylhxyd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycXJpYmtidnFneHBreWxoeHlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ4MzA1MDgsImV4cCI6MjA4MDQwNjUwOH0.DllabvxJhRdJVWL91xKugKDMBnZr-jFLuqE7pZguq-g';

console.log('🚀 FileFlow Pro - Initializing...');

// Initialize Supabase client
let supabase;
try {
    if (window.supabase) {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: true
            }
        });
        console.log('✅ Supabase client initialized');
    } else {
        console.warn('⚠️ Supabase library not loaded, running in demo mode');
    }
} catch (error) {
    console.error('❌ Supabase initialization error:', error);
}

// ==============================================
// APPLICATION STATE
// ==============================================
const AppState = {
    currentUser: null,
    files: [],
    selectedFiles: new Set(),
    uploadQueue: [],
    currentView: 'auth',
    searchQuery: '',
    sortBy: 'newest',
    viewMode: 'grid',
    totalStorage: 0,
    usedStorage: 0,
    maxStorage: 10 * 1024 * 1024 * 1024, // 10GB in bytes
    isLoading: false,
    isDemoMode: false
};

// ==============================================
// NOTIFICATION SYSTEM
// ==============================================
class NotificationSystem {
    constructor() {
        this.notyf = new Notyf({
            duration: 4000,
            position: { x: 'right', y: 'bottom' },
            types: [
                {
                    type: 'success',
                    background: '#10b981',
                    icon: false
                },
                {
                    type: 'error',
                    background: '#ef4444',
                    icon: false
                },
                {
                    type: 'warning',
                    background: '#f59e0b',
                    icon: false
                },
                {
                    type: 'info',
                    background: '#3b82f6',
                    icon: false
                }
            ]
        });
    }

    show(message, type = 'info') {
        this.notyf.open({
            type,
            message
        });
    }

    success(message) {
        this.show(message, 'success');
    }

    error(message) {
        this.show(message, 'error');
    }

    warning(message) {
        this.show(message, 'warning');
    }

    info(message) {
        this.show(message, 'info');
    }
}

const notifications = new NotificationSystem();

// ==============================================
// DOM ELEMENTS
// ==============================================
const elements = {
    // Layout
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    sidebar: document.getElementById('sidebar'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    mainContent: document.getElementById('mainContent'),
    
    // User
    userAvatar: document.getElementById('userAvatar'),
    userName: document.getElementById('userName'),
    userEmail: document.getElementById('userEmail'),
    storageProgress: document.getElementById('storageProgress'),
    storagePercent: document.getElementById('storagePercent'),
    storageText: document.getElementById('storageText'),
    
    // Navigation
    navItems: document.querySelectorAll('.nav-item'),
    logoutBtn: document.getElementById('logoutBtn'),
    
    // Auth Elements
    loginTab: document.getElementById('loginTab'),
    signupTab: document.getElementById('signupTab'),
    loginForm: document.getElementById('loginForm'),
    signupForm: document.getElementById('signupForm'),
    switchToLogin: document.getElementById('switchToLogin'),
    loginEmail: document.getElementById('loginEmail'),
    loginPassword: document.getElementById('loginPassword'),
    loginButton: document.getElementById('loginButton'),
    loginError: document.getElementById('loginError'),
    signupName: document.getElementById('signupName'),
    signupEmail: document.getElementById('signupEmail'),
    signupPassword: document.getElementById('signupPassword'),
    confirmPassword: document.getElementById('confirmPassword'),
    agreeTerms: document.getElementById('agreeTerms'),
    signupButton: document.getElementById('signupButton'),
    signupError: document.getElementById('signupError'),
    googleLogin: document.getElementById('googleLogin'),
    githubLogin: document.getElementById('githubLogin'),
    passwordStrength: document.getElementById('passwordStrength'),
    
    // Top Bar
    searchInput: document.getElementById('searchInput'),
    quickUploadBtn: document.getElementById('quickUploadBtn'),
    notificationsBtn: document.getElementById('notificationsBtn'),
    notificationBadge: document.getElementById('notificationBadge'),
    quickActionsBtn: document.getElementById('quickActionsBtn'),
    quickActionsMenu: document.getElementById('quickActionsMenu'),
    
    // Dashboard
    greeting: document.getElementById('greeting'),
    fileCount: document.getElementById('fileCount'),
    totalFiles: document.getElementById('totalFiles'),
    sharedFiles: document.getElementById('sharedFiles'),
    totalDownloads: document.getElementById('totalDownloads'),
    collaborators: document.getElementById('collaborators'),
    uploadBannerBtn: document.getElementById('uploadBannerBtn'),
    actionButtons: document.querySelectorAll('.action-btn'),
    recentFilesContainer: document.getElementById('recentFilesContainer'),
    
    // Files View
    filesView: document.getElementById('filesView'),
    viewMode: document.getElementById('viewMode'),
    createFolderBtn: document.getElementById('createFolderBtn'),
    bulkUploadBtn: document.getElementById('bulkUploadBtn'),
    bulkActionsBar: document.getElementById('bulkActionsBar'),
    selectedCount: document.getElementById('selectedCount'),
    filesContainer: document.getElementById('filesContainer'),
    filesLoading: document.getElementById('filesLoading'),
    emptyFilesState: document.getElementById('emptyFilesState'),
    uploadEmptyBtn: document.getElementById('uploadEmptyBtn'),
    
    // Upload Modal
    uploadModal: document.getElementById('uploadModal'),
    closeUploadModal: document.getElementById('closeUploadModal'),
    uploadDropzone: document.getElementById('uploadDropzone'),
    fileUploadInput: document.getElementById('fileUploadInput'),
    compressImages: document.getElementById('compressImages'),
    encryptFiles: document.getElementById('encryptFiles'),
    virusScan: document.getElementById('virusScan'),
    backupEnabled: document.getElementById('backupEnabled'),
    uploadProgressSection: document.getElementById('uploadProgressSection'),
    uploadQueue: document.getElementById('uploadQueue'),
    cancelUpload: document.getElementById('cancelUpload'),
    startUploadBtn: document.getElementById('startUploadBtn'),
    
    // Views
    views: document.querySelectorAll('.view')
};

// ==============================================
// INITIALIZATION
// ==============================================
document.addEventListener('DOMContentLoaded', async () => {
    console.log('📄 FileFlow Pro - Starting initialization...');
    
    try {
        showLoading();
        
        // Check if Supabase is available
        if (!supabase) {
            AppState.isDemoMode = true;
            console.log('🔶 Running in DEMO MODE (no Supabase connection)');
            showView('auth');
            setupEventListeners();
            hideLoading();
            return;
        }
        
        // Check for existing session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
            console.warn('⚠️ Session check error:', sessionError.message);
            AppState.isDemoMode = true;
            showView('auth');
            notifications.info('Running in demo mode. Sign in to test features.');
        } else if (session) {
            console.log('✅ User session found:', session.user.email);
            AppState.currentUser = session.user;
            await initializeDashboard();
            showView('dashboard');
        } else {
            console.log('👤 No active session - showing auth view');
            showView('auth');
        }
        
        // Setup auth state listener
        supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('🔐 Auth state changed:', event);
            
            if (event === 'SIGNED_IN' && session) {
                AppState.currentUser = session.user;
                AppState.isDemoMode = false;
                await initializeDashboard();
                showView('dashboard');
                notifications.success('Welcome to FileFlow Pro!');
            } else if (event === 'SIGNED_OUT') {
                AppState.currentUser = null;
                AppState.files = [];
                AppState.selectedFiles.clear();
                AppState.uploadQueue = [];
                showView('auth');
                notifications.info('Logged out successfully');
            } else if (event === 'USER_UPDATED') {
                console.log('👤 User updated');
                AppState.currentUser = session.user;
                updateUserProfile();
            }
        });
        
        setupEventListeners();
        
    } catch (error) {
        console.error('❌ Initialization error:', error);
        AppState.isDemoMode = true;
        showView('auth');
        notifications.warning('Running in demo mode. Some features limited.');
    } finally {
        hideLoading();
        console.log('✅ FileFlow Pro initialization complete');
    }
});

// ==============================================
// AUTHENTICATION FUNCTIONS
// ==============================================
async function signInWithEmail(email, password) {
    try {
        if (AppState.isDemoMode) {
            return simulateAuth('login', { email, password });
        }
        
        showAuthLoading();
        
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: password.trim()
        });
        
        if (error) throw error;
        
        return { success: true };
        
    } catch (error) {
        console.error('❌ Sign in error:', error);
        showAuthError(error.message);
        return { success: false, error: error.message };
    } finally {
        hideAuthLoading();
    }
}

async function signUpWithEmail(name, email, password) {
    try {
        if (AppState.isDemoMode) {
            return simulateAuth('signup', { name, email, password });
        }
        
        // Validation
        if (password.length < 8) {
            throw new Error('Password must be at least 8 characters');
        }
        
        if (password !== elements.confirmPassword.value) {
            throw new Error('Passwords do not match');
        }
        
        if (!elements.agreeTerms.checked) {
            throw new Error('You must agree to the terms and conditions');
        }
        
        showAuthLoading();
        
        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password: password.trim(),
            options: {
                data: {
                    full_name: name.trim(),
                    avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=4361ee&color=fff`
                },
                emailRedirectTo: window.location.origin
            }
        });
        
        if (error) throw error;
        
        if (data.user?.identities?.length === 0) {
            throw new Error('User with this email already exists');
        }
        
        notifications.success('Account created successfully! Please check your email to verify your account.');
        return { success: true };
        
    } catch (error) {
        console.error('❌ Sign up error:', error);
        showAuthError(error.message);
        return { success: false, error: error.message };
    } finally {
        hideAuthLoading();
    }
}

async function signInWithGitHub() {
    try {
        if (AppState.isDemoMode) {
            notifications.info('GitHub OAuth requires Supabase setup. Running in demo mode.');
            return simulateAuth('github', {});
        }
        
        // GitHub OAuth with redirect
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'github',
            options: {
                redirectTo: `${window.location.origin}/auth/callback`,
                scopes: 'read:user,user:email'
            }
        });
        
        if (error) throw error;
        
    } catch (error) {
        console.error('❌ GitHub OAuth error:', error);
        
        if (error.message.includes('GitHub')) {
            notifications.error('GitHub authentication failed. Please check your OAuth configuration.');
        } else {
            notifications.error('Authentication failed. Please try again.');
        }
    }
}

async function signOut() {
    try {
        if (AppState.isDemoMode) {
            // Demo mode logout
            AppState.currentUser = null;
            AppState.files = [];
            AppState.selectedFiles.clear();
            AppState.uploadQueue = [];
            AppState.isDemoMode = true;
            showView('auth');
            notifications.success('Logged out (demo mode)');
            return;
        }
        
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        
    } catch (error) {
        console.error('❌ Sign out error:', error);
        notifications.error('Failed to sign out');
    }
}

// Demo mode authentication simulation
function simulateAuth(type, credentials) {
    return new Promise((resolve) => {
        showAuthLoading();
        
        setTimeout(() => {
            if (type === 'login' || type === 'signup') {
                const name = credentials.name || credentials.email.split('@')[0];
                AppState.currentUser = {
                    id: 'demo-user-' + Date.now(),
                    email: credentials.email,
                    user_metadata: {
                        full_name: name,
                        avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4361ee&color=fff`
                    }
                };
                
                AppState.isDemoMode = true;
                initializeDashboard();
                showView('dashboard');
                notifications.success(`Welcome ${name}! (Demo Mode)`);
                resolve({ success: true });
            } else if (type === 'github') {
                const demoName = 'GitHub User';
                AppState.currentUser = {
                    id: 'github-demo-' + Date.now(),
                    email: 'github-user@example.com',
                    user_metadata: {
                        full_name: demoName,
                        avatar_url: 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png'
                    }
                };
                
                AppState.isDemoMode = true;
                initializeDashboard();
                showView('dashboard');
                notifications.success(`Welcome ${demoName}! (GitHub Demo)`);
                resolve({ success: true });
            }
            
            hideAuthLoading();
        }, 1500);
    });
}

function showAuthLoading() {
    const activeForm = document.querySelector('.auth-form.active');
    if (activeForm) {
        const submitBtn = activeForm.querySelector('.auth-primary-btn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<div class="spinner w-4 h-4 mx-auto border-2"></div>';
        }
    }
}

function hideAuthLoading() {
    const activeForm = document.querySelector('.auth-form.active');
    if (activeForm) {
        const submitBtn = activeForm.querySelector('.auth-primary-btn');
        if (submitBtn) {
            submitBtn.disabled = false;
            if (activeForm.id === 'loginForm') {
                submitBtn.textContent = 'Sign In';
            } else {
                submitBtn.textContent = 'Create Account';
            }
        }
    }
}

function showAuthError(message) {
    const activeForm = document.querySelector('.auth-form.active');
    if (activeForm) {
        const errorDiv = activeForm.querySelector('.auth-error');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.classList.remove('hidden');
            
            // Auto-hide after 5 seconds
            setTimeout(() => {
                errorDiv.classList.add('hidden');
            }, 5000);
        }
    }
}

function checkPasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    return strength;
}

// ==============================================
// VIEW MANAGEMENT
// ==============================================
function showView(viewName) {
    // If trying to access protected views without auth, redirect to auth
    const protectedViews = ['dashboard', 'files', 'recent', 'shared', 'trash', 'settings'];
    
    if (protectedViews.includes(viewName) && !AppState.currentUser) {
        viewName = 'auth';
        notifications.warning('Please sign in to access this page');
    }
    
    // Hide all views
    elements.views.forEach(view => {
        view.classList.remove('active');
        view.classList.add('hidden');
    });
    
    // Show selected view
    const targetView = document.getElementById(`${viewName}View`);
    if (targetView) {
        targetView.classList.remove('hidden');
        targetView.classList.add('active');
        AppState.currentView = viewName;
    }
    
    // Update navigation (only if logged in)
    if (AppState.currentUser) {
        elements.navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.view === viewName) {
                item.classList.add('active');
            }
        });
        
        // Show sidebar and top bar when logged in
        elements.sidebar.classList.remove('hidden');
        document.querySelector('.top-bar').classList.remove('hidden');
        document.querySelector('.footer').classList.remove('hidden');
        elements.mobileMenuBtn.classList.remove('hidden');
        
        // Update UI for demo mode
        if (AppState.isDemoMode) {
            const demoBadge = document.createElement('div');
            demoBadge.className = 'demo-badge';
            demoBadge.textContent = 'DEMO MODE';
            demoBadge.style.cssText = `
                position: fixed;
                top: 10px;
                right: 10px;
                background: #f59e0b;
                color: white;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: bold;
                z-index: 1000;
            `;
            document.body.appendChild(demoBadge);
        }
    } else {
        // Hide sidebar and top bar when not logged in
        elements.sidebar.classList.add('hidden');
        document.querySelector('.top-bar').classList.add('hidden');
        document.querySelector('.footer').classList.add('hidden');
        elements.mobileMenuBtn.classList.add('hidden');
        
        // Remove demo badge if exists
        const demoBadge = document.querySelector('.demo-badge');
        if (demoBadge) demoBadge.remove();
    }
    
    // Load content based on view
    if (viewName === 'files' && AppState.currentUser) {
        loadUserFiles();
    }
    
    if (viewName === 'dashboard' && AppState.currentUser) {
        updateDashboardStats();
        updateGreeting();
    }
}

// ==============================================
// DASHBOARD FUNCTIONS
// ==============================================
async function initializeDashboard() {
    if (!AppState.currentUser) return;
    
    showLoading();
    
    try {
        updateUserProfile();
        await loadUserFiles();
        updateDashboardStats();
        updateGreeting();
        
        if (AppState.isDemoMode) {
            console.log('🔶 Dashboard initialized in DEMO MODE');
        }
        
    } catch (error) {
        console.error('❌ Dashboard initialization error:', error);
        notifications.error('Failed to load dashboard');
    } finally {
        hideLoading();
    }
}

function updateUserProfile() {
    if (!AppState.currentUser) return;
    
    const name = AppState.currentUser.user_metadata?.full_name || 
                 AppState.currentUser.email?.split('@')[0] || 'User';
    const email = AppState.currentUser.email || 'user@example.com';
    const initial = name.charAt(0).toUpperCase();
    
    elements.userName.textContent = name;
    elements.userEmail.textContent = email;
    elements.userAvatar.textContent = initial;
    
    // If we have an avatar URL, use it
    if (AppState.currentUser.user_metadata?.avatar_url) {
        elements.userAvatar.innerHTML = `<img src="${AppState.currentUser.user_metadata.avatar_url}" alt="${name}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
    } else {
        elements.userAvatar.innerHTML = `<span>${initial}</span>`;
    }
}

function updateStorageUsage() {
    if (!AppState.currentUser) return;
    
    // Calculate storage usage
    AppState.usedStorage = AppState.files.reduce((sum, file) => sum + (file.file_size || 0), 0);
    const percentage = Math.min((AppState.usedStorage / AppState.maxStorage) * 100, 100);
    
    // Update UI
    if (elements.storageProgress) {
        elements.storageProgress.style.width = `${percentage}%`;
    }
    if (elements.storagePercent) {
        elements.storagePercent.textContent = `${Math.round(percentage)}%`;
    }
    if (elements.storageText) {
        elements.storageText.textContent = `${formatFileSize(AppState.usedStorage)} of ${formatFileSize(AppState.maxStorage)} used`;
    }
}

function updateDashboardStats() {
    if (!AppState.currentUser) return;
    
    // Update file count
    const fileCount = AppState.files.length;
    elements.fileCount.textContent = fileCount;
    elements.totalFiles.textContent = fileCount;
    
    // Update other stats (simulated for demo)
    elements.sharedFiles.textContent = Math.floor(fileCount * 0.3);
    elements.totalDownloads.textContent = fileCount * 2;
    elements.collaborators.textContent = Math.max(1, Math.floor(fileCount / 5));
    
    // Update storage
    updateStorageUsage();
}

function updateGreeting() {
    const hour = new Date().getHours();
    let greeting = 'Good morning!';
    
    if (hour >= 12 && hour < 17) {
        greeting = 'Good afternoon!';
    } else if (hour >= 17) {
        greeting = 'Good evening!';
    }
    
    if (elements.greeting) {
        elements.greeting.textContent = greeting;
    }
}

// ==============================================
// FILE MANAGEMENT
// ==============================================
async function loadUserFiles() {
    if (!AppState.currentUser) return;
    
    showFilesLoading();
    
    try {
        if (AppState.isDemoMode) {
            // Demo mode - generate sample files
            await new Promise(resolve => setTimeout(resolve, 800));
            
            AppState.files = [
                {
                    id: '1',
                    file_name: 'Project_Documentation.pdf',
                    file_size: 2.5 * 1024 * 1024,
                    file_type: 'application/pdf',
                    uploaded_at: new Date(Date.now() - 86400000).toISOString(),
                    file_url: '#',
                    is_favorite: true
                },
                {
                    id: '2',
                    file_name: 'Vacation_Photos.zip',
                    file_size: 45 * 1024 * 1024,
                    file_type: 'application/zip',
                    uploaded_at: new Date(Date.now() - 172800000).toISOString(),
                    file_url: '#',
                    is_favorite: false
                },
                {
                    id: '3',
                    file_name: 'Financial_Report.xlsx',
                    file_size: 1.2 * 1024 * 1024,
                    file_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    uploaded_at: new Date(Date.now() - 259200000).toISOString(),
                    file_url: '#',
                    is_favorite: true
                },
                {
                    id: '4',
                    file_name: 'Presentation_Slides.pptx',
                    file_size: 8.7 * 1024 * 1024,
                    file_type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                    uploaded_at: new Date(Date.now() - 345600000).toISOString(),
                    file_url: '#',
                    is_favorite: false
                },
                {
                    id: '5',
                    file_name: 'Team_Photo.jpg',
                    file_size: 3.8 * 1024 * 1024,
                    file_type: 'image/jpeg',
                    uploaded_at: new Date(Date.now() - 432000000).toISOString(),
                    file_url: '#',
                    is_favorite: true
                }
            ];
        } else {
            // Supabase mode - fetch real files
            const { data: files, error } = await supabase
                .from('files')
                .select('*')
                .eq('user_id', AppState.currentUser.id)
                .eq('is_trashed', false)
                .order('uploaded_at', { ascending: false });
            
            if (error) throw error;
            
            AppState.files = files || [];
        }
        
        displayFiles(AppState.files);
        
        // Update UI
        if (AppState.files.length > 0) {
            elements.emptyFilesState.classList.add('hidden');
        } else {
            elements.emptyFilesState.classList.remove('hidden');
        }
        
        // Update recent files in dashboard
        updateRecentFiles();
        
    } catch (error) {
        console.error('❌ Error loading files:', error);
        notifications.error('Failed to load files');
        AppState.files = [];
        displayFiles([]);
    } finally {
        hideFilesLoading();
    }
}

function displayFiles(files) {
    if (!elements.filesContainer) return;
    
    elements.filesContainer.innerHTML = '';
    
    if (!files || files.length === 0) {
        return;
    }
    
    // Filter and sort files based on current settings
    let filteredFiles = [...files];
    
    // Apply search filter
    if (AppState.searchQuery) {
        const query = AppState.searchQuery.toLowerCase();
        filteredFiles = filteredFiles.filter(file => 
            file.file_name.toLowerCase().includes(query) ||
            file.file_type.toLowerCase().includes(query)
        );
    }
    
    // Apply sorting
    filteredFiles.sort((a, b) => {
        switch (AppState.sortBy) {
            case 'name':
                return a.file_name.localeCompare(b.file_name);
            case 'size':
                return b.file_size - a.file_size;
            case 'date':
            case 'newest':
            default:
                return new Date(b.uploaded_at) - new Date(a.uploaded_at);
        }
    });
    
    // Display files
    filteredFiles.forEach(file => {
        const fileCard = createFileCard(file);
        elements.filesContainer.appendChild(fileCard);
    });
}

function createFileCard(file) {
    const card = document.createElement('div');
    card.className = 'file-card';
    card.dataset.fileId = file.id;
    
    const icon = getFileIcon(file.file_type);
    const size = formatFileSize(file.file_size);
    const date = formatDate(file.uploaded_at);
    const isSelected = AppState.selectedFiles.has(file.id);
    
    card.innerHTML = `
        <div class="file-card-header">
            <div class="file-checkbox">
                <input type="checkbox" class="file-checkbox-input" ${isSelected ? 'checked' : ''}>
            </div>
            <div class="file-icon">
                <i class="${icon}"></i>
            </div>
            <div class="file-info">
                <h4 class="file-name">${escapeHtml(file.file_name)}</h4>
                <p class="file-meta">${size} • ${date}</p>
            </div>
            <div class="file-actions">
                <button class="file-action-btn favorite-btn" title="Favorite">
                    <i class="${file.is_favorite ? 'fas' : 'far'} fa-star"></i>
                </button>
                <button class="file-action-btn menu-btn" title="More options">
                    <i class="fas fa-ellipsis-v"></i>
                </button>
            </div>
        </div>
        <div class="file-card-actions">
            <a href="${file.file_url}" download="${file.file_name}" class="file-action-btn download-btn">
                <i class="fas fa-download"></i> Download
            </a>
            <button class="file-action-btn preview-btn" onclick="previewFile('${file.id}')">
                <i class="fas fa-eye"></i> Preview
            </button>
            <button class="file-action-btn share-btn" onclick="shareFile('${file.id}')">
                <i class="fas fa-share-alt"></i> Share
            </button>
        </div>
    `;
    
    // Add event listeners
    const checkbox = card.querySelector('.file-checkbox-input');
    checkbox.addEventListener('change', (e) => toggleFileSelection(file.id, e.target.checked));
    
    const favoriteBtn = card.querySelector('.favorite-btn');
    favoriteBtn.addEventListener('click', (e) => toggleFavorite(file.id, e));
    
    const menuBtn = card.querySelector('.menu-btn');
    menuBtn.addEventListener('click', (e) => showFileContextMenu(e, file));
    
    return card;
}

function toggleFileSelection(fileId, selected) {
    if (selected) {
        AppState.selectedFiles.add(fileId);
    } else {
        AppState.selectedFiles.delete(fileId);
    }
    
    updateBulkActionsBar();
}

function toggleFavorite(fileId, event) {
    event.stopPropagation();
    
    const fileIndex = AppState.files.findIndex(f => f.id === fileId);
    if (fileIndex !== -1) {
        AppState.files[fileIndex].is_favorite = !AppState.files[fileIndex].is_favorite;
        displayFiles(AppState.files);
        notifications.info(AppState.files[fileIndex].is_favorite ? 'Added to favorites' : 'Removed from favorites');
    }
}

function updateBulkActionsBar() {
    if (!elements.bulkActionsBar) return;
    
    if (AppState.selectedFiles.size > 0) {
        elements.bulkActionsBar.classList.remove('hidden');
        elements.selectedCount.textContent = AppState.selectedFiles.size;
    } else {
        elements.bulkActionsBar.classList.add('hidden');
    }
}

function updateRecentFiles() {
    if (!elements.recentFilesContainer) return;
    
    const recentFiles = AppState.files.slice(0, 5); // Get 5 most recent files
    
    if (recentFiles.length === 0) {
        elements.recentFilesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <p>No recent files</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="recent-files-list">';
    
    recentFiles.forEach(file => {
        const icon = getFileIcon(file.file_type);
        const size = formatFileSize(file.file_size);
        const date = formatDate(file.uploaded_at, true);
        
        html += `
            <div class="recent-file-item">
                <div class="recent-file-icon">
                    <i class="${icon}"></i>
                </div>
                <div class="recent-file-info">
                    <h5>${escapeHtml(file.file_name)}</h5>
                    <p>${size} • ${date}</p>
                </div>
                <button class="recent-file-action" onclick="previewFile('${file.id}')">
                    <i class="fas fa-external-link-alt"></i>
                </button>
            </div>
        `;
    });
    
    html += '</div>';
    elements.recentFilesContainer.innerHTML = html;
}

function showFileContextMenu(event, file) {
    event.stopPropagation();
    
    // Remove any existing context menu
    const existingMenu = document.querySelector('.file-context-menu');
    if (existingMenu) existingMenu.remove();
    
    // Create context menu
    const menu = document.createElement('div');
    menu.className = 'file-context-menu';
    menu.style.cssText = `
        position: absolute;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        padding: 8px 0;
        min-width: 180px;
        z-index: 1000;
        border: 1px solid #e5e7eb;
    `;
    
    menu.innerHTML = `
        <button class="context-menu-item" onclick="downloadFile('${file.id}')">
            <i class="fas fa-download"></i> Download
        </button>
        <button class="context-menu-item" onclick="previewFile('${file.id}')">
            <i class="fas fa-eye"></i> Preview
        </button>
        <button class="context-menu-item" onclick="shareFile('${file.id}')">
            <i class="fas fa-share-alt"></i> Share
        </button>
        <hr style="margin: 4px 0; border-color: #e5e7eb;">
        <button class="context-menu-item" onclick="renameFile('${file.id}')">
            <i class="fas fa-edit"></i> Rename
        </button>
        <button class="context-menu-item text-red-500" onclick="deleteFile('${file.id}')">
            <i class="fas fa-trash"></i> Delete
        </button>
    `;
    
    // Position and show menu
    menu.style.left = `${event.pageX}px`;
    menu.style.top = `${event.pageY}px`;
    document.body.appendChild(menu);
    
    // Close menu when clicking outside
    const closeMenu = (e) => {
        if (!menu.contains(e.target)) {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        }
    };
    
    setTimeout(() => document.addEventListener('click', closeMenu), 10);
}

// ==============================================
// FILE UPLOAD SYSTEM
// ==============================================
function setupFileUpload() {
    if (!elements.fileUploadInput || !elements.uploadDropzone) return;
    
    // File input change
    elements.fileUploadInput.addEventListener('change', handleFileSelect);
    
    // Upload dropzone click
    elements.uploadDropzone.addEventListener('click', () => {
        elements.fileUploadInput.click();
    });
    
    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        elements.uploadDropzone.addEventListener(eventName, preventDefaults, false);
    });
    
    ['dragenter', 'dragover'].forEach(eventName => {
        elements.uploadDropzone.addEventListener(eventName, () => {
            elements.uploadDropzone.classList.add('dragover');
        }, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        elements.uploadDropzone.addEventListener(eventName, () => {
            elements.uploadDropzone.classList.remove('dragover');
        }, false);
    });
    
    elements.uploadDropzone.addEventListener('drop', handleDrop, false);
}

function handleFileSelect(e) {
    const files = e.target.files;
    handleFiles(files);
    e.target.value = ''; // Reset input
}

function handleDrop(e) {
    const files = e.dataTransfer.files;
    handleFiles(files);
}

function handleFiles(files) {
    if (!AppState.currentUser) {
        notifications.error('Please sign in to upload files');
        return;
    }
    
    const fileArray = Array.from(files);
    
    // Validate files
    const validFiles = fileArray.filter(file => {
        if (file.size > 100 * 1024 * 1024) { // 100MB limit
            notifications.warning(`"${file.name}" exceeds 100MB limit`);
            return false;
        }
        
        // Check file type
        const allowedTypes = [
            'image/', 'video/', 'audio/', 'text/',
            'application/pdf', 'application/msword',
            'application/vnd.openxmlformats-officedocument',
            'application/zip', 'application/x-rar-compressed'
        ];
        
        const isValidType = allowedTypes.some(type => file.type.startsWith(type));
        if (!isValidType) {
            notifications.warning(`"${file.name}" has an unsupported file type`);
            return false;
        }
        
        return true;
    });
    
    if (validFiles.length === 0) {
        if (fileArray.length > 0) {
            notifications.error('No valid files to upload');
        }
        return;
    }
    
    // Add to upload queue
    AppState.uploadQueue.push(...validFiles);
    updateUploadQueue();
    
    // Show upload progress section
    elements.uploadProgressSection.classList.remove('hidden');
    
    notifications.info(`Added ${validFiles.length} file(s) to upload queue`);
}

function updateUploadQueue() {
    if (!elements.uploadQueue) return;
    
    elements.uploadQueue.innerHTML = '';
    
    if (AppState.uploadQueue.length === 0) {
        elements.uploadProgressSection.classList.add('hidden');
        return;
    }
    
    AppState.uploadQueue.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'upload-queue-item';
        item.innerHTML = `
            <div class="upload-item-content">
                <div class="upload-item-info">
                    <i class="${getFileIcon(file.type)}"></i>
                    <div>
                        <p class="upload-item-name">${escapeHtml(file.name)}</p>
                        <p class="upload-item-size">${formatFileSize(file.size)}</p>
                        <div class="upload-progress-bar">
                            <div class="upload-progress-fill" style="width: 0%"></div>
                        </div>
                    </div>
                </div>
                <button class="upload-item-remove" data-index="${index}">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        elements.uploadQueue.appendChild(item);
    });
    
    // Add remove listeners
    document.querySelectorAll('.upload-item-remove').forEach(button => {
        button.addEventListener('click', (e) => {
            const index = parseInt(e.currentTarget.dataset.index);
            AppState.uploadQueue.splice(index, 1);
            updateUploadQueue();
        });
    });
}

async function startUpload() {
    if (AppState.uploadQueue.length === 0) {
        notifications.warning('No files to upload');
        return;
    }
    
    if (!AppState.currentUser) {
        notifications.error('Please sign in to upload files');
        return;
    }
    
    const options = {
        compress: elements.compressImages?.checked || false,
        encrypt: elements.encryptFiles?.checked || false,
        virusScan: elements.virusScan?.checked || false,
        backup: elements.backupEnabled?.checked || false
    };
    
    let successCount = 0;
    let errorCount = 0;
    
    // Show upload progress
    const progressBars = document.querySelectorAll('.upload-progress-fill');
    
    for (let i = 0; i < AppState.uploadQueue.length; i++) {
        const file = AppState.uploadQueue[i];
        
        try {
            // Simulate upload progress
            for (let progress = 0; progress <= 100; progress += 20) {
                await new Promise(resolve => setTimeout(resolve, 100));
                if (progressBars[i]) {
                    progressBars[i].style.width = `${progress}%`;
                }
            }
            
            const result = await uploadFile(file, options);
            
            if (result.success) {
                successCount++;
                if (progressBars[i]) {
                    progressBars[i].style.backgroundColor = '#10b981';
                }
            } else {
                errorCount++;
                if (progressBars[i]) {
                    progressBars[i].style.backgroundColor = '#ef4444';
                }
            }
        } catch (error) {
            console.error('Upload error:', error);
            errorCount++;
        }
    }
    
    // Clear queue after delay
    setTimeout(() => {
        AppState.uploadQueue = [];
        updateUploadQueue();
        
        // Show summary
        if (errorCount === 0) {
            notifications.success(`Successfully uploaded ${successCount} file(s)`);
        } else {
            notifications.warning(`Uploaded ${successCount} file(s), ${errorCount} failed`);
        }
        
        // Refresh files and storage
        loadUserFiles();
        updateStorageUsage();
        
        // Close modal
        closeModal();
    }, 1000);
}

async function uploadFile(file, options = {}) {
    try {
        if (AppState.isDemoMode) {
            // Demo mode - simulate upload
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Add to files list
            const newFile = {
                id: 'demo-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                file_name: file.name,
                file_size: file.size,
                file_type: file.type || 'application/octet-stream',
                uploaded_at: new Date().toISOString(),
                file_url: '#',
                is_favorite: false
            };
            
            AppState.files.unshift(newFile);
            return { success: true, file: newFile };
        }
        
        // Supabase mode - actual upload
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const filePath = `${AppState.currentUser.id}/${fileName}`;
        
        // Upload to storage
        const { data, error: uploadError } = await supabase.storage
            .from('user-files')
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: false
            });
        
        if (uploadError) throw uploadError;
        
        // Get public URL
        const { data: urlData } = supabase.storage
            .from('user-files')
            .getPublicUrl(filePath);
        
        // Save to database
        const { error: dbError } = await supabase
            .from('files')
            .insert([{
                user_id: AppState.currentUser.id,
                file_name: file.name,
                storage_path: filePath,
                file_url: urlData.publicUrl,
                file_size: file.size,
                file_type: file.type || 'application/octet-stream',
                uploaded_at: new Date().toISOString(),
                is_trashed: false
            }]);
        
        if (dbError) throw dbError;
        
        return { success: true };
        
    } catch (error) {
        console.error('❌ Upload error:', error);
        return { success: false, error: error.message };
    }
}

// ==============================================
// UTILITY FUNCTIONS
// ==============================================
function getFileIcon(mimeType) {
    if (!mimeType) return 'fas fa-file';
    
    const type = mimeType.toLowerCase();
    
    if (type.startsWith('image/')) return 'fas fa-file-image';
    if (type.includes('pdf')) return 'fas fa-file-pdf';
    if (type.includes('word') || type.includes('document')) return 'fas fa-file-word';
    if (type.includes('excel') || type.includes('spreadsheet')) return 'fas fa-file-excel';
    if (type.includes('powerpoint') || type.includes('presentation')) return 'fas fa-file-powerpoint';
    if (type.startsWith('video/')) return 'fas fa-file-video';
    if (type.startsWith('audio/')) return 'fas fa-file-audio';
    if (type.includes('zip') || type.includes('tar') || type.includes('rar') || type.includes('archive')) return 'fas fa-file-archive';
    if (type.includes('text/') || type.includes('json') || type.includes('javascript') || type.includes('xml')) return 'fas fa-file-code';
    if (type.includes('csv')) return 'fas fa-file-csv';
    
    return 'fas fa-file';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateString, short = false) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (short) {
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
    }
    
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function showLoading() {
    if (elements.loadingOverlay) {
        elements.loadingOverlay.classList.remove('hidden');
    }
}

function hideLoading() {
    if (elements.loadingOverlay) {
        elements.loadingOverlay.classList.add('hidden');
    }
}

function showFilesLoading() {
    if (elements.filesLoading) {
        elements.filesLoading.classList.remove('hidden');
    }
}

function hideFilesLoading() {
    if (elements.filesLoading) {
        elements.filesLoading.classList.add('hidden');
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.classList.add('hidden');
    });
    document.body.style.overflow = '';
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ==============================================
// EVENT LISTENERS SETUP
// ==============================================
function setupEventListeners() {
    console.log('🔧 Setting up event listeners...');
    
    // Mobile menu toggle
    if (elements.mobileMenuBtn) {
        elements.mobileMenuBtn.addEventListener('click', () => {
            elements.sidebar.classList.toggle('active');
        });
    }
    
    // Navigation
    elements.navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            if (view) {
                showView(view);
            }
            
            // Close mobile menu on mobile
            if (window.innerWidth < 1024) {
                elements.sidebar.classList.remove('active');
            }
        });
    });
    
    // Authentication tabs
    if (elements.loginTab && elements.signupTab) {
        elements.loginTab.addEventListener('click', () => {
            elements.loginTab.classList.add('active');
            elements.signupTab.classList.remove('active');
            elements.loginForm.classList.add('active');
            elements.signupForm.classList.remove('active');
            elements.loginError.classList.add('hidden');
            elements.signupError.classList.add('hidden');
        });
        
        elements.signupTab.addEventListener('click', () => {
            elements.signupTab.classList.add('active');
            elements.loginTab.classList.remove('active');
            elements.signupForm.classList.add('active');
            elements.loginForm.classList.remove('active');
            elements.loginError.classList.add('hidden');
            elements.signupError.classList.add('hidden');
        });
    }
    
    // Switch to login link
    if (elements.switchToLogin) {
        elements.switchToLogin.addEventListener('click', () => {
            elements.loginTab.click();
        });
    }
    
    // Email login
    if (elements.loginButton) {
        elements.loginButton.addEventListener('click', async () => {
            const email = elements.loginEmail.value;
            const password = elements.loginPassword.value;
            
            if (!email || !password) {
                showAuthError('Please fill in all fields');
                return;
            }
            
            await signInWithEmail(email, password);
        });
        
        // Enter key to submit login
        elements.loginPassword.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                elements.loginButton.click();
            }
        });
    }
    
    // Email signup
    if (elements.signupButton) {
        elements.signupButton.addEventListener('click', async () => {
            const name = elements.signupName.value;
            const email = elements.signupEmail.value;
            const password = elements.signupPassword.value;
            
            if (!name || !email || !password) {
                showAuthError('Please fill in all fields');
                return;
            }
            
            await signUpWithEmail(name, email, password);
        });
    }
    
    // GitHub login
    if (elements.githubLogin) {
        elements.githubLogin.addEventListener('click', signInWithGitHub);
    }
    
    // Logout
    if (elements.logoutBtn) {
        elements.logoutBtn.addEventListener('click', async () => {
            await signOut();
        });
    }
    
    // Search with debounce
    if (elements.searchInput) {
        elements.searchInput.addEventListener('input', debounce((e) => {
            AppState.searchQuery = e.target.value;
            if (AppState.currentView === 'files') {
                displayFiles(AppState.files);
            }
        }, 300));
    }
    
    // Upload buttons
    const uploadButtons = [
        elements.quickUploadBtn,
        elements.uploadBannerBtn,
        elements.bulkUploadBtn,
        elements.uploadEmptyBtn
    ];
    
    uploadButtons.forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => openModal('uploadModal'));
        }
    });
    
    // Close upload modal
    if (elements.closeUploadModal) {
        elements.closeUploadModal.addEventListener('click', closeModal);
    }
    
    if (elements.cancelUpload) {
        elements.cancelUpload.addEventListener('click', closeModal);
    }
    
    // Start upload
    if (elements.startUploadBtn) {
        elements.startUploadBtn.addEventListener('click', startUpload);
    }
    
    // Quick actions menu
    if (elements.quickActionsBtn && elements.quickActionsMenu) {
        elements.quickActionsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            elements.quickActionsMenu.classList.toggle('hidden');
        });
        
        // Close when clicking outside
        document.addEventListener('click', () => {
            elements.quickActionsMenu.classList.add('hidden');
        });
    }
    
    // Setup file upload
    setupFileUpload();
    
    // Quick action buttons
    elements.actionButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            handleQuickAction(action);
        });
    });
    
    // Password strength indicator
    if (elements.signupPassword) {
        elements.signupPassword.addEventListener('input', (e) => {
            const strength = checkPasswordStrength(e.target.value);
            const strengthBar = elements.passwordStrength;
            
            if (strengthBar) {
                strengthBar.className = 'password-strength';
                
                if (e.target.value === '') {
                    strengthBar.style.width = '0%';
                } else if (strength < 2) {
                    strengthBar.classList.add('weak');
                } else if (strength < 3) {
                    strengthBar.classList.add('fair');
                } else if (strength < 5) {
                    strengthBar.classList.add('strong');
                } else {
                    strengthBar.classList.add('very-strong');
                }
            }
        });
    }
    
    // Close modals on escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
    
    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
    });
    
    console.log('✅ Event listeners setup complete');
}

function handleQuickAction(action) {
    switch (action) {
        case 'upload':
            openModal('uploadModal');
            break;
        case 'share':
            notifications.info('Share feature coming soon!');
            break;
        case 'folder':
            notifications.info('Folder creation coming soon!');
            break;
        case 'scan':
            notifications.info('File scanning coming soon!');
            break;
    }
}

// ==============================================
// GLOBAL FUNCTIONS (for inline event handlers)
// ==============================================
window.previewFile = function(fileId) {
    const file = AppState.files.find(f => f.id === fileId);
    if (!file) return;
    
    if (file.file_url && file.file_url !== '#') {
        window.open(file.file_url, '_blank');
    } else {
        notifications.info('File preview generated (demo mode)');
        // In a real app, you would show a modal with file preview
    }
};

window.downloadFile = function(fileId) {
    const file = AppState.files.find(f => f.id === fileId);
    if (!file) return;
    
    if (file.file_url && file.file_url !== '#') {
        const link = document.createElement('a');
        link.href = file.file_url;
        link.download = file.file_name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } else {
        notifications.info('File download simulated (demo mode)');
    }
};

window.shareFile = function(fileId) {
    const file = AppState.files.find(f => f.id === fileId);
    if (!file) return;
    
    notifications.info(`Share link for "${file.file_name}" generated`);
    // In a real app, you would show a share modal
};

window.renameFile = function(fileId) {
    const file = AppState.files.find(f => f.id === fileId);
    if (!file) return;
    
    const newName = prompt('Enter new file name:', file.file_name);
    if (newName && newName.trim() !== '' && newName !== file.file_name) {
        file.file_name = newName.trim();
        displayFiles(AppState.files);
        notifications.success('File renamed');
    }
};

window.deleteFile = function(fileId) {
    const file = AppState.files.find(f => f.id === fileId);
    if (!file) return;
    
    if (confirm(`Are you sure you want to delete "${file.file_name}"?`)) {
        AppState.files = AppState.files.filter(f => f.id !== fileId);
        AppState.selectedFiles.delete(fileId);
        displayFiles(AppState.files);
        updateBulkActionsBar();
        updateDashboardStats();
        updateStorageUsage();
        notifications.success('File deleted');
    }
};

window.downloadSelected = function() {
    if (AppState.selectedFiles.size === 0) return;
    
    if (AppState.isDemoMode) {
        notifications.info(`Downloading ${AppState.selectedFiles.size} files (demo mode)`);
        return;
    }
    
    // In a real app, you would create a zip file or multiple downloads
    notifications.info(`Preparing download of ${AppState.selectedFiles.size} files...`);
};

window.shareSelected = function() {
    if (AppState.selectedFiles.size === 0) return;
    notifications.info(`Share ${AppState.selectedFiles.size} selected files (feature coming soon)`);
};

window.deleteSelected = function() {
    if (AppState.selectedFiles.size === 0) return;
    
    if (confirm(`Delete ${AppState.selectedFiles.size} selected files? This cannot be undone.`)) {
        AppState.files = AppState.files.filter(file => !AppState.selectedFiles.has(file.id));
        AppState.selectedFiles.clear();
        displayFiles(AppState.files);
        updateBulkActionsBar();
        updateDashboardStats();
        updateStorageUsage();
        notifications.success('Selected files deleted');
    }
};

window.clearSelection = function() {
    AppState.selectedFiles.clear();
    updateBulkActionsBar();
    
    // Uncheck all checkboxes
    document.querySelectorAll('.file-checkbox-input').forEach(cb => {
        cb.checked = false;
    });
};

// ==============================================
// DEBUG FUNCTIONS
// ==============================================
window.debugApp = function() {
    console.group('🧠 FileFlow Pro - Debug Information');
    console.log('Current User:', AppState.currentUser);
    console.log('Files Count:', AppState.files.length);
    console.log('Selected Files:', AppState.selectedFiles.size);
    console.log('Upload Queue:', AppState.uploadQueue.length);
    console.log('Current View:', AppState.currentView);
    console.log('Demo Mode:', AppState.isDemoMode);
    console.log('Used Storage:', formatFileSize(AppState.usedStorage));
    console.log('Max Storage:', formatFileSize(AppState.maxStorage));
    console.log('Supabase Available:', !AppState.isDemoMode);
    console.groupEnd();
    
    notifications.info('Debug info logged to console');
};

window.testUpload = async function() {
    if (!AppState.currentUser) {
        notifications.error('Please sign in first');
        return;
    }
    
    // Create a test file
    const content = 'This is a test file for FileFlow Pro\nCreated: ' + new Date().toISOString();
    const testFile = new File([content], 'test-file-' + Date.now() + '.txt', {
        type: 'text/plain'
    });
    
    // Add to upload queue
    AppState.uploadQueue = [testFile];
    updateUploadQueue();
    
    // Open upload modal
    openModal('uploadModal');
    
    notifications.info('Test file added to upload queue');
};

// ==============================================
// INITIALIZATION COMPLETE
// ==============================================
console.log('🎉 FileFlow Pro JavaScript loaded successfully!');
console.log('📝 Available debug commands:');
console.log('   • debugApp() - View application state');
console.log('   • testUpload() - Test file upload functionality');