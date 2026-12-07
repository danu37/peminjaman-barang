<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;
use App\Services\PengembalianService;

final class PengembalianController extends BaseController
{
    public function index(): never
    {
        $page=max(1,(int)($_GET['page']??1));$limit=15;$offset=($page-1)*$limit;$db=Database::connection();
        $total=(int)$db->query('SELECT COUNT(*) FROM pengembalian')->fetchColumn();
        $s=$db->prepare('SELECT pg.*,p.id_user,p.id_barang,p.jumlah,u.nama_lengkap nama_peminjam,b.nama_barang,pet.nama_lengkap nama_petugas FROM pengembalian pg JOIN peminjaman p ON p.id_peminjaman=pg.id_peminjaman JOIN users u ON u.id_user=p.id_user JOIN barang b ON b.id_barang=p.id_barang JOIN users pet ON pet.id_user=pg.id_petugas ORDER BY pg.id_pengembalian DESC LIMIT ? OFFSET ?');
        $s->bindValue(1,$limit,\PDO::PARAM_INT);$s->bindValue(2,$offset,\PDO::PARAM_INT);$s->execute();
        Response::success(['items'=>$s->fetchAll(),'pagination'=>['page'=>$page,'per_page'=>$limit,'total'=>$total]]);
    }
    public function store(array $p, array $user): never
    {
        $d=$this->body();$this->validate($d,['id_peminjaman'=>'required|integer|min:1','tgl_kembali'=>'required|date','kondisi_kembali'=>'required|in:baik,rusak ringan,rusak berat','catatan'=>'nullable|string|max:255']);
        $this->run(fn()=>(new PengembalianService())->process((int)$d['id_peminjaman'],(int)$user['id_user'],$d),'Pengembalian berhasil diproses',201);
    }
}
