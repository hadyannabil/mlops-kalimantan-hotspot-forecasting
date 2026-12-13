# BaraKal · Kalimantan Hotspot Forecasting

[Dashboard](https://barakal.vercel.app/) · [Contoh simulasi Samarinda](https://barakal.vercel.app/?halaman=simulasi&wilayah=Kota+Samarinda&tanggal=2026-09-13) · [Proyek MLOps](https://github.com/hadyannabil/mlops-kalimantan-hotspot-forecasting)

BaraKal menampilkan deteksi hotspot NASA FIRMS untuk 56 kabupaten dan kota di Kalimantan. Pengunjung dapat membandingkan prediksi lonjakan dengan label aktual, mengunduh data harian, dan mengubah riwayat deteksi untuk menguji model. Tanggal pengamatan pada data uji mencakup 1 Agustus sampai 27 September 2026. Ini adalah demo historis untuk riset. Jangan menggunakannya sebagai peringatan kebakaran.

## Menjalankan aplikasi

Gunakan Node.js 24 dan npm. Dari direktori dashboard, jalankan perintah berikut.

```sh
npm ci
npm test
npm run dev
```

Gunakan `npm run build` untuk memeriksa TypeScript dan membuat situs statis di `dist/`. Sajikan isi folder tersebut di root domain. Seluruh aset termasuk font, poligon, data uji, dan model dilayani dari domain yang sama. Tidak perlu token, API key, Docker, atau server MLflow untuk mencoba demo.

## Cara kerja

- Model asli adalah KalimantanHotspotSpikeRF v1, run MLflow `0c95822681c640168f647d6f3a8e623d`. Ekspor menyimpan struktur 100 pohon dan bobot kelas di daun. Inferensi TypeScript mengikuti urutan OneHotEncoder dan konversi float32 pada scikit-learn.
- Delapan jumlah deteksi harian menghasilkan selisih, lag 1/2/3/7 hari, rata-rata 3/7 hari, maksimum dan simpangan baku sampel 7 hari. Bulan, hari dalam tahun, dan wilayah melengkapi 13 fitur. Input historis mempertahankan simpangan baku dari preprocessing agar pembulatan aslinya terjaga. Simulasi menghitung ulang fitur dari nilai masukan.
- Label positif berarti ada kenaikan harian lebih dari 8 deteksi dalam satu dari tiga hari setelah tanggal pengamatan. Hanya fitur hingga tanggal itu yang masuk ke model. Label aktual digunakan untuk evaluasi. Skor di atas 0,5 menghasilkan kelas SPIKE.
- Uji otomatis membandingkan 3.248 skor dengan hasil Python hingga toleransi 1e-10. Matriks uji berisi 389 negatif benar, 1.053 positif palsu, 15 negatif palsu, dan 1.791 positif benar. AP validasi 0,6188 adalah metrik pemilihan model. Model menghasilkan banyak alarm palsu dan mengalami pergeseran distribusi.
- Halaman evaluasi menjelaskan arsitektur MLOps di repositori. Monitoring, load balancer, dan pelatihan berjalan terpisah dari aplikasi statis ini.

## Ekspor ulang dari artefak yang sama

Ekspor hanya diperlukan untuk mereproduksi JSON. Siapkan data dengan DVC pada repositori utama. Gunakan Python 3.12 dengan scikit-learn 1.9.0, skops 0.16.0, pandas, NumPy dan Shapely. Ekspor memeriksa SHA-256 kedua artefak dan AP validasi sebelum menyimpan hasil uji.

```sh
# Dari root repositori proyek MLOps
dvc pull -r dagshub data/processed/hotspot_model_ready.csv.dvc docker_assets/model.dvc
cd dashboard
curl -fL https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2_simplified.geojson -o /tmp/adm2.json
curl -fL https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson -o /tmp/coast.json
python scripts/export.py ../data/processed/hotspot_model_ready.csv ../docker_assets/model/model.skops /tmp/adm2.json /tmp/coast.json
npm test
```

## Sumber dan atribusi

- Data agregat [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/) VIIRS NOAA-20 dari dataset pemodelan yang dikelola melalui DVC.
- Batas administratif [geoBoundaries gbOpen](https://www.geoboundaries.org/) IDN-ADM2-22746128, BPS, World Food Programme dan OCHA ROAP, 2020, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). Poligon disederhanakan, diproyeksikan, dan dipotong untuk layar. Marker menunjukkan agregat wilayah, bukan koordinat api.
- Peta dasar [Natural Earth](https://www.naturalearthdata.com/), domain publik. Font Plus Jakarta Sans (SIL OFL 1.1) dan ikon Lucide (ISC).

## Deployment Vercel

Gunakan folder `dashboard/` sebagai root proyek untuk deployment dari repositori ini. Pilih preset Vite, jalankan `npm ci` lalu `npm run build`, dan gunakan direktori keluaran `dist`. Build memakai JSON yang sudah diekspor di `public/`. Kredensial DVC dan NASA FIRMS tidak diperlukan di Vercel.
