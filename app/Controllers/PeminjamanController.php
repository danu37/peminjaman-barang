<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;
use App\Services\PeminjamanService;

final class PeminjamanController extends BaseController
{
    public function index(array $p, array $user): never
    {
        $db=Database::connection();$where=[];$values=[];
        if($user['role']==='peminjam'){$where[]='p.id_user=?';$values[]=$user['id_user'];}
        if(!empty($_GET['status'])){$where[]='p.status=?';$values[]=$_GET['status'];}
        if(!empty($_GET['q'])){$where[]='(u.nama_lengkap LIKE ? OR b.nama_barang LIKE ?)';$q='%'.$_GET['q'].'%';$values[]=$q;$values[]=$q;}
        $base=' FROM peminjaman p JOIN users u ON u.id_user=p.id_user JOIN barang b ON b.id_barang=p.id_barang LEFT JOIN users pet ON pet.id_user=p.id_petugas LEFT JOIN pengembalian pg ON pg.id_peminjaman=p.id_peminjaman';
        $page=max(1,(int)($_GET['page']??1));$limit=15;$offset=($page-1)*$limit;$w=$where?' WHERE '.implode(' AND ',$where):'';
        $c=$db->prepare('SELECT COUNT(*)'.$base.$w);$c->execute($values);$total=(int)$c->fetchColumn();
        $s=$db->prepare('SELECT p.*,u.nama_lengkap nama_peminjam,b.nama_barang,pet.nama_lengkap nama_petugas,pg.tgl_kembali,pg.denda,pg.kondisi_kembali'.$base.$w.' ORDER BY p.id_peminjaman DESC LIMIT ? OFFSET ?');
        foreach($values as $i=>$v)$s->bindValue($i+1,$v);$s->bindValue(count($values)+1,$limit,\PDO::PARAM_INT);$s->bindValue(count($values)+2,$offset,\PDO::PARAM_INT);$s->execute();
        Response::success(['items'=>$s->fetchAll(),'pagination'=>['page'=>$page,'per_page'=>$limit,'total'=>$total]]);
    }
    public function show(array $p, array $user): never
    {
        $s=Database::connection()->prepare('SELECT p.*,u.nama_lengkap nama_peminjam,u.no_telp no_telp_peminjam,b.kode_barang,b.barcode,b.nama_barang,k.nama_kategori,pet.nama_lengkap nama_petugas,pg.tgl_kembali,pg.denda,pg.hari_terlambat,pg.kondisi_kembali,pg.catatan catatan_pengembalian FROM peminjaman p JOIN users u ON u.id_user=p.id_user JOIN barang b ON b.id_barang=p.id_barang JOIN kategori k ON k.id_kategori=b.id_kategori LEFT JOIN users pet ON pet.id_user=p.id_petugas LEFT JOIN pengembalian pg ON pg.id_peminjaman=p.id_peminjaman WHERE p.id_peminjaman=?');
        $s->execute([$this->id($p)]);$r=$s->fetch();if(!$r)Response::error('Peminjaman tidak ditemukan.',404);
        if($user['role']==='peminjam' && (int)$r['id_user']!==(int)$user['id_user'])Response::error('Tidak boleh melihat peminjaman pengguna lain.',403);
        Response::success($r);
    }
    public function store(array $p, array $user): never
    {
        $d=$this->body();
        if(isset($d['items']) && is_array($d['items'])){
            $this->validate($d,['tgl_pinjam'=>'required|date','tgl_kembali_rencana'=>'required|date','catatan'=>'nullable|string|max:255']);
            if($d['tgl_kembali_rencana']<$d['tgl_pinjam'])Response::error('Tanggal kembali harus sama atau setelah tanggal pinjam.',422);
            $this->run(function()use($user,$d){
                $ids=(new PeminjamanService())->createBatch((int)$user['id_user'],$d['items'],$d);
                return ['id_peminjaman'=>$ids[0]??0,'ids'=>$ids,'count'=>count($ids)];
            },'Pengajuan peminjaman berhasil',201);
        }
        $this->validate($d,['id_barang'=>'required|integer|min:1','jumlah'=>'required|integer|min:1','tgl_pinjam'=>'required|date','tgl_kembali_rencana'=>'required|date','catatan'=>'nullable|string|max:255']);
        if($d['tgl_kembali_rencana']<$d['tgl_pinjam'])Response::error('Tanggal kembali harus sama atau setelah tanggal pinjam.',422);
        $this->run(fn()=>['id_peminjaman'=>(new PeminjamanService())->create((int)$user['id_user'],$d)],'Pengajuan peminjaman berhasil',201);
    }
    public function approve(array $p, array $user): never
    {
        $this->run(function()use($p,$user){(new PeminjamanService())->approve($this->id($p),(int)$user['id_user']);return null;},'Peminjaman berhasil disetujui');
    }
    public function reject(array $p, array $user): never
    {
        $d=$this->body();$this->validate($d,['catatan'=>'nullable|string|max:255']);
        $note=isset($d['catatan'])&&trim((string)$d['catatan'])!==''?trim((string)$d['catatan']):null;
        $this->run(function()use($p,$user,$note){(new PeminjamanService())->reject($this->id($p),(int)$user['id_user'],$note);return null;},'Peminjaman berhasil ditolak');
    }
}
