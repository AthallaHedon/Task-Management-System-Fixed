/**
 * Enhanced Task Model - Task dengan fitur tambahan untuk Day 2 (Simplified)
 * * Fitur baru:
 * - Multi-user support (ada ownerId dan assigneeId)
 * - Categories (work, personal, study, dll)
 * - Due dates dengan deteksi otomatis status terlambat (overdue)
 * - Status yang lebih detail & Time tracking sederhana
 */
class EnhancedTask {
    constructor(title, description, ownerId, options = {}) {
        // 1. Validasi Input Dasar
        if (!title || title.trim() === '') {
            throw new Error('Judul task wajib diisi');
        }
        if (!ownerId) {
            throw new Error('Owner ID wajib diisi untuk keamanan multi-user');
        }
        
        // 2. Properties Dasar
        this._id = this._generateId();
        this._title = title.trim();
        this._description = description ? description.trim() : '';
        this._ownerId = ownerId;
        this._assigneeId = options.assigneeId || ownerId; // Default ditugaskan ke pembuatnya sendiri
        
        // 3. Atribut Tambahan Day 2 (Menggunakan Helper Validasi Internal)
        this._category = this._validateCategory(options.category || 'personal');
        this._tags = Array.isArray(options.tags) ? options.tags : [];
        this._priority = this._validatePriority(options.priority || 'medium');
        this._status = this._validateStatus(options.status || 'pending');
        
        // 4. Date & Deadline Properties
        this._dueDate = options.dueDate ? new Date(options.dueDate) : null;
        this._createdAt = new Date();
        this._updatedAt = new Date();
        this._completedAt = null;
        
        // 5. Time Tracking & Catatan
        this._estimatedHours = options.estimatedHours || 0;
        this._actualHours = 0;
        this._notes = [];
    }
    
    // ==========================================
    // GETTER METHODS (Akses Read-Only dari Luar)
    // ==========================================
    get id() { return this._id; }
    get title() { return this._title; }
    get description() { return this._description; }
    get ownerId() { return this._ownerId; }
    get assigneeId() { return this._assigneeId; }
    get category() { return this._category; }
    get tags() { return [...this._tags]; }
    get priority() { return this._priority; }
    get status() { return this._status; }
    get dueDate() { return this._dueDate; }
    get createdAt() { return this._createdAt; }
    get updatedAt() { return this._updatedAt; }
    get completedAt() { return this._completedAt; }
    get estimatedHours() { return this._estimatedHours; }
    get actualHours() { return this._actualHours; }
    get notes() { return [...this._notes]; }
    
    // ==========================================
    // COMPUTED PROPERTIES (Data Hasil Kalkulasi Otomatis)
    // ==========================================
    get isCompleted() {
        return this._status === 'completed';
    }
    
    get isOverdue() {
        if (!this._dueDate || this.isCompleted) return false;
        return new Date() > this._dueDate; // Bernilai true jika waktu sekarang melewati deadline
    }
    
    get daysUntilDue() {
        if (!this._dueDate) return null;
        const today = new Date();
        const diffTime = this._dueDate - today;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Rumus milidetik ke hitungan hari
    }
    
    // ==========================================
    // PUBLIC METHODS (Operasi Manipulasi Data)
    // ==========================================
    updateTitle(newTitle) {
        if (!newTitle || newTitle.trim() === '') throw new Error('Judul task tidak boleh kosong');
        this._title = newTitle.trim();
        this._updateTimestamp();
    }

    updateDescription(newDescription) {
        this._description = newDescription ? newDescription.trim() : '';
        this._updateTimestamp();
    }
    
    // UPDATE FITUR DAY 4: Validasi menggunakan daftar kategori terbaru
    updateCategory(newCategory) {
        this._category = this._validateCategory(newCategory);
        this._updateTimestamp();
    }
    
    // FITUR BARU DAY 4: Menampilkan label cantik nama kategori
    getCategoryDisplayName() {
        const categoryNames = {
            'work': 'Work & Business',
            'personal': 'Personal',
            'study': 'Study & Learning',
            'health': 'Health & Fitness',
            'finance': 'Finance & Money',
            'shopping': 'Shopping',
            'other': 'Other'
        };
        
        return categoryNames[this._category] || this._category;
    }

    // FITUR BARU DAY 4: Pengecekan kategori internal objek
    isInCategory(category) {
        return this._category === category;
    }
    
    updatePriority(newPriority) {
        this._priority = this._validatePriority(newPriority);
        this._updateTimestamp();
    }
    
    updateStatus(newStatus) {
        const oldStatus = this._status;
        this._status = this._validateStatus(newStatus);
        
        // Otomatis catat waktu selesai jika status diubah ke 'completed'
        if (newStatus === 'completed' && oldStatus !== 'completed') {
            this._completedAt = new Date();
        } else if (newStatus !== 'completed') {
            this._completedAt = null;
        }
        this._updateTimestamp();
    }
    
    setDueDate(dueDate) {
        this._dueDate = dueDate ? new Date(dueDate) : null;
        this._updateTimestamp();
    }
    
    assignTo(userId) {
        this._assigneeId = userId;
        this._updateTimestamp();
    }
    
    addNote(note) {
        if (note && note.trim()) {
            this._notes.push({
                id: Date.now(),
                content: note.trim(),
                createdAt: new Date()
            });
            this._updateTimestamp();
        }
    }

    addTag(tag) {
        if (tag && tag.trim()) {
            const cleanTag = tag.trim().toLowerCase();
            if (!this._tags.includes(cleanTag)) {
                this._tags.push(cleanTag);
                this._updateTimestamp();
            }
        }
    }
    
    removeTag(tag) {
        if (tag && tag.trim()) {
            const cleanTag = tag.trim().toLowerCase();
            if (this._tags.includes(cleanTag)) {
                this._tags = this._tags.filter(t => t !== cleanTag);
                this._updateTimestamp();
            }
        }
    }
    
    // Serialisasi untuk penyimpanan LocalStorage
    toJSON() {
        return {
            id: this._id,
            title: this._title,
            description: this._description,
            ownerId: this._ownerId,
            assigneeId: this._assigneeId,
            category: this._category,
            tags: this._tags,
            priority: this._priority,
            status: this._status,
            dueDate: this._dueDate ? this._dueDate.toISOString() : null,
            createdAt: this._createdAt.toISOString(),
            updatedAt: this._updatedAt.toISOString(),
            completedAt: this._completedAt ? this._completedAt.toISOString() : null,
            estimatedHours: this._estimatedHours,
            actualHours: this._actualHours,
            notes: this._notes
        };
    }
    
    // Rekonstruksi objek dari teks JSON LocalStorage
    static fromJSON(data) {
        const task = new EnhancedTask(data.title, data.description, data.ownerId, {
            assigneeId: data.assigneeId,
            category: data.category,
            tags: data.tags,
            priority: data.priority,
            status: data.status,
            dueDate: data.dueDate,
            estimatedHours: data.estimatedHours
        });
        
        task._id = data.id;
        task._createdAt = new Date(data.createdAt);
        task._updatedAt = new Date(data.updatedAt);
        task._completedAt = data.completedAt ? new Date(data.completedAt) : null;
        task._actualHours = data.actualHours || 0;
        task._notes = data.notes || [];
        return task;
    }

    // ==========================================
    // STATIC METHODS (Metode Global Kelas)
    // ==========================================
    static getAvailableCategories() {
        return ['work', 'personal', 'study', 'health', 'finance', 'shopping', 'other'];
    }
    
    // ==========================================
    // PRIVATE HELPERS (Validasi dan Proteksi Internal)
    // ==========================================
    _generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    _updateTimestamp() {
        this._updatedAt = new Date();
    }
    
    _validateCategory(category) {
        // UPDATE: Ditambahkan 'shopping' ke dalam list agar sinkron dengan static method Day 4
        const valid = EnhancedTask.getAvailableCategories();
        if (!valid.includes(category.toLowerCase())) {
            throw new Error(`Kategori tidak valid: ${category}. Pilihan: ${valid.join(', ')}`);
        }
        return category.toLowerCase();
    }
    
    _validatePriority(priority) {
        const valid = ['low', 'medium', 'high', 'urgent'];
        if (!valid.includes(priority.toLowerCase())) {
            throw new Error(`Prioritas tidak valid: ${priority}. Pilihan: ${valid.join(', ')}`);
        }
        return priority.toLowerCase();
    }
    
    _validateStatus(status) {
        const valid = ['pending', 'in-progress', 'blocked', 'completed', 'cancelled'];
        if (!valid.includes(status.toLowerCase())) {
            throw new Error(`Status tidak valid: ${status}. Pilihan: ${valid.join(', ')}`);
        }
        return status.toLowerCase();
    }
}

// Export agar fleksibel bisa dipakai di browser maupun node testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EnhancedTask;
} else {
    window.EnhancedTask = EnhancedTask;
}