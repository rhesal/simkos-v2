/**
 * SimKos — Modul Aset & Inventaris Helper (Fase 2-R)
 * Algoritma alokasi area proporsional, pengecekan kelengkapan data,
 * dan pengecekan otorisasi peran pengguna.
 */

/**
 * Menghitung alokasi proporsional luas bersama untuk pola penggunaan campuran.
 * 
 * Aturan matematis:
 * - p = luas_usaha / (luas_usaha + luas_nonusaha)
 * - luas_bersama_usaha = p * luas_bersama
 * - luas_usaha_efektif = luas_usaha + luas_bersama_usaha
 * - luas_total = luas_usaha + luas_nonusaha + luas_bersama
 * - porsi_usaha_persen = (luas_usaha_efektif / luas_total) * 100 = p * 100
 * 
 * Penanganan penyebut nol:
 * Jika (luas_usaha + luas_nonusaha) === 0, fungsi TIDAK menghasilkan persentase otomatis
 * (mengembalikan null untuk porsi dan luas efektif, dengan isZeroDenominator: true).
 */
export function calculateSharedAreaAllocation(luasUsaha, luasNonUsaha, luasBersama = 0) {
  const u = parseFloat(luasUsaha) || 0
  const n = parseFloat(luasNonUsaha) || 0
  const b = parseFloat(luasBersama) || 0

  const luasTotal = u + n + b
  const denominator = u + n

  if (denominator <= 0) {
    return {
      luasUsaha: u,
      luasNonUsaha: n,
      luasBersama: b,
      luasTotal,
      luasUsahaEfektif: null,
      luasNonUsahaEfektif: null,
      ratioUsaha: null,
      porsiUsahaPersen: null,
      isZeroDenominator: true,
      canCalculate: false,
    }
  }

  const p = u / denominator
  const luasBersamaUsaha = p * b
  const luasBersamaNonUsaha = (1 - p) * b
  const luasUsahaEfektif = u + luasBersamaUsaha
  const luasNonUsahaEfektif = n + luasBersamaNonUsaha
  const porsiUsahaPersen = p * 100

  return {
    luasUsaha: u,
    luasNonUsaha: n,
    luasBersama: b,
    luasTotal,
    luasUsahaEfektif: Math.round(luasUsahaEfektif * 100) / 100,
    luasNonUsahaEfektif: Math.round(luasNonUsahaEfektif * 100) / 100,
    ratioUsaha: p,
    porsiUsahaPersen: Math.round(porsiUsahaPersen * 100) / 100,
    isZeroDenominator: false,
    canCalculate: true,
  }
}

/**
 * Pengecekan kelengkapan data aset untuk indikator draf.
 */
export function inspectAssetCompleteness(asset, components = []) {
  const missing = []
  const addMissing = (label) => {
    if (!missing.includes(label)) missing.push(label)
  }

  if (!asset.nama_aset || !asset.nama_aset.trim()) {
    addMissing('Nama aset')
  }

  // Cek komponen perolehan awal
  const mainComp = components.find(c => c.jenis_pekerjaan === 'bangunan_awal' || c.jenis_pekerjaan === 'perolehan_baru') || components[0]

  if (!mainComp) {
    addMissing('Komponen perolehan awal')
  } else {
    if (mainComp.biaya_perolehan === null || mainComp.biaya_perolehan === undefined) {
      addMissing('Biaya perolehan')
    }
    if (!mainComp.tanggal_siap_guna && !mainComp.tahun_perolehan) {
      addMissing('Tanggal atau tahun perolehan')
    }
    if (asset.kategori_aset === 'gedung' && mainComp.pola_penggunaan === 'campuran') {
      const area = calculateSharedAreaAllocation(mainComp.luas_khusus_usaha, mainComp.luas_nonusaha, mainComp.luas_bersama)
      if (!area.canCalculate) {
        addMissing('Luas khusus kos/nonusaha')
      }
    }
    if (mainComp.metode_penyusutan === 'garis_lurus' && !mainComp.masa_manfaat_bulan) {
      addMissing('Masa manfaat penyusutan')
    }
  }

  // Selaraskan dengan validasi activate_asset untuk komponen non-tanah
  if (asset.kategori_aset !== 'tanah' && components.length > 0) {
    if (components.some(c => c.status_kapitalisasi === 'perlu_telaah')) {
      addMissing('Keputusan kapitalisasi (masih perlu telaah)')
    }
    for (const c of components) {
      if (c.status_kapitalisasi !== 'kapitalisasi') continue
      if (c.biaya_perolehan === null || c.biaya_perolehan === undefined || Number(c.biaya_perolehan) < 0) {
        addMissing('Biaya perolehan')
      }
      if (!c.tanggal_siap_guna) {
        addMissing('Tanggal siap guna')
      }
      if (!c.masa_manfaat_bulan || Number(c.masa_manfaat_bulan) <= 0) {
        addMissing('Masa manfaat penyusutan')
      }
      if (c.porsi_usaha_persen === null || c.porsi_usaha_persen === undefined || Number(c.porsi_usaha_persen) < 0 || Number(c.porsi_usaha_persen) > 100) {
        addMissing('Porsi usaha (%)')
      }
      if (c.metode_penyusutan !== 'garis_lurus') {
        addMissing('Metode penyusutan (garis lurus)')
      }
    }
  }

  return {
    isComplete: missing.length === 0,
    missingFields: missing,
  }
}

/**
 * Mengambil peran pengguna saat ini (admin, owner, staff).
 */
export async function getCurrentUserRole(supabaseClient) {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) return null
    const { data, error } = await supabaseClient
      .from('organization_members')
      .select('role')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle()
    if (error || !data) return null
    return data.role
  } catch {
    return null
  }
}

/**
 * Label human-readable untuk kategori aset.
 */
export function getAssetCategoryLabel(kategori) {
  const map = {
    tanah: 'Tanah',
    gedung: 'Gedung',
    fasilitas_kamar: 'Fasilitas Kamar',
    fasilitas_umum: 'Fasilitas Umum',
    kendaraan: 'Kendaraan',
    elektronik_kantor: 'Elektronik Kantor',
    lainnya: 'Lainnya',
  }
  return map[kategori] || 'Aset'
}

/**
 * Icon visual untuk kategori aset.
 */
export function getAssetCategoryIcon(kategori) {
  const map = {
    tanah: '🏞️',
    gedung: '🏢',
    fasilitas_kamar: '🛏️',
    fasilitas_umum: '🚿',
    kendaraan: '🛵',
    elektronik_kantor: '💻',
    lainnya: '📦',
  }
  return map[kategori] || '📦'
}
