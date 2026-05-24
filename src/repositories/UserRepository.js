/**
 * User Repository - Mengelola penyimpanan dan pengambilan data User
 * * Menerapkan Repository Pattern:
 * - Memisahkan logika bisnis dari detail penyimpanan (Storage)
 * - Menyediakan Cache In-Memory (Map) untuk pembacaan data yang cepat
 */

// === 1. BAGIAN PALING ATAS FILE ===
const userModel = (typeof require !== 'undefined') ? require('../models/User') : window.User;

class UserRepository {
    constructor(storageManager) {
        this.storage = storageManager;
        this.users = new Map(); // Cache memori lokal
        this.storageKey = 'users';
        
        // Muat data yang sudah ada di LocalStorage saat aplikasi dinyalakan
        this._loadUsersFromStorage();
    }
    
    /**
     * Mendaftarkan user baru ke sistem
     * @param {Object} userData - Terdiri dari { username, email, fullName }
     */
    create(userData) {
        try {
            // Cek duplikasi username
            if (this.findByUsername(userData.username)) {
                throw new Error(`Username '${userData.username}' sudah digunakan`);
            }
            
            // Cek duplikasi email
            if (this.findByEmail(userData.email)) {
                throw new Error(`Email '${userData.email}' sudah digunakan`);
            }
            
            // Buat objek User baru menggunakan referensi aman userModel
            const user = new userModel(userData.username, userData.email, userData.fullName);
            
            // Simpan ke cache memory & sinkronisasi ke LocalStorage
            this.users.set(user.id, user);
            this._saveUsersToStorage();
            
            return user;
        } catch (error) {
            console.error('Error di UserRepository.create:', error);
            throw error;
        }
    }
    
    findById(id) {
        return this.users.get(id) || null;
    }
    
    findByUsername(username) {
        if (!username) return null;
        const normalized = username.toLowerCase().trim();
        for (const user of this.users.values()) {
            if (user.username === normalized) return user;
        }
        return null;
    }
    
    findByEmail(email) {
        if (!email) return null;
        const normalized = email.toLowerCase().trim();
        for (const user of this.users.values()) {
            if (user.email === normalized) return user;
        }
        return null;
    }
    
    findAll() {
        return Array.from(this.users.values());
    }
    
    findActive() {
        return this.findAll().filter(user => user.isActive);
    }

    /**
     * Mencari user berdasarkan username, email, atau nama lengkap (case-insensitive)
     * @param {string} query - Kata kunci pencarian
     * @returns {User[]} Array berisi objek User yang cocok
     */
    search(query) {
        if (!query || typeof query !== 'string') return [];
        
        const cleanQuery = query.toLowerCase().trim();
        if (cleanQuery === '') return [];

        return this.findAll().filter(user => {
            const matchUsername = user.username && user.username.toLowerCase().includes(cleanQuery);
            const matchEmail = user.email && user.email.toLowerCase().includes(cleanQuery);
            const matchFullName = user.fullName && user.fullName.toLowerCase().includes(cleanQuery);
            
            return matchUsername || matchEmail || matchFullName;
        });
    }
    
    update(id, updates) {
        const user = this.findById(id);
        if (!user) return null;
        
        try {
            if (updates.fullName !== undefined || updates.email !== undefined) {
                user.updateProfile(updates.fullName, updates.email);
            }
            if (updates.preferences) {
                user.updatePreferences(updates.preferences);
            }
            if (updates.isActive !== undefined) {
                updates.isActive ? user.activate() : user.deactivate();
            }
            
            this._saveUsersToStorage();
            return user;
        } catch (error) {
            console.error('Error di UserRepository.update:', error);
            throw error;
        }
    }
    
    recordLogin(id) {
        const user = this.findById(id);
        if (user) {
            user.recordLogin();
            this._saveUsersToStorage();
        }
        return user;
    }
    
    // Private methods untuk menjembatani ke StorageManager
    _loadUsersFromStorage() {
        try {
            const dataMentah = this.storage.load(this.storageKey, []);
            dataMentah.forEach(item => {
                try {
                    const user = userModel.fromJSON(item);
                    this.users.set(user.id, user);
                } catch (e) {
                    console.error('Gagal memuat baris data user:', item, e);
                }
            });
        } catch (error) {
            console.error('Gagal total memuat database users:', error);
        }
    }
    
    _saveUsersToStorage() {
        try {
            const arrayData = this.findAll().map(user => user.toJSON());
            this.storage.save(this.storageKey, arrayData);
        } catch (error) {
            console.error('Gagal menyimpan database users:', error);
        }
    }
}

// === 2. BAGIAN PALING BAWAH FILE (PERBAIKAN DISINI) ===
// Daftarkan ke global window browser secara eksplisit agar fungsinya (seperti findAll) terbaca penuh
if (typeof window !== 'undefined') {
    window.UserRepository = UserRepository;
}

// Tetap export untuk kebutuhan pengujian Jest (Node.js)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UserRepository;
}
