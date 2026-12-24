<?php
header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('America/Santo_Domingo');

$accion = $_GET['accion'] ?? '';
$input = json_decode(file_get_contents('php://input'), true) ?: [];
if (!$accion && isset($input['accion'])) $accion = $input['accion'];

$fileProductos = __DIR__ . '/productos.json';
$fileFacturas  = __DIR__ . '/facturas.json';

function leer($file) {
    if (!file_exists($file)) return [];
    $data = json_decode(file_get_contents($file), true);
    return is_array($data) ? $data : [];
}
function guardar($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}
function responder($arr) {
    echo json_encode($arr, JSON_UNESCAPED_UNICODE);
    exit;
}

switch ($accion) {
    case 'obtener_productos':
        responder(['status' => 'ok', 'productos' => leer($fileProductos)]);
        break;

    case 'agregar_producto':
        $nombre = trim($input['nombre'] ?? '');
        $precio = floatval($input['precio'] ?? 0);
        if (!$nombre || $precio <= 0) responder(['status' => 'error', 'mensaje' => 'Datos inválidos']);
        $productos = leer($fileProductos);
        $productos[] = [
            'id' => time() + rand(1, 999),
            'nombre' => $nombre,
            'precio' => $precio
        ];
        guardar($fileProductos, $productos);
        responder(['status' => 'ok', 'mensaje' => 'Producto agregado']);
        break;

    case 'eliminar_producto':
        $id = $input['id'] ?? 0;
        $productos = array_filter(leer($fileProductos), fn($p) => $p['id'] != $id);
        guardar($fileProductos, array_values($productos));
        responder(['status' => 'ok', 'mensaje' => 'Producto eliminado']);
        break;

    case 'facturar':
        $cliente = trim($input['cliente'] ?? '');
        $items   = $input['items'] ?? [];
        $total   = floatval($input['total'] ?? 0);
        $pagado  = floatval($input['pagado'] ?? 0);
        $adeuda  = floatval($input['adeuda'] ?? 0);
        if (!$cliente || empty($items)) responder(['status' => 'error', 'mensaje' => 'Datos incompletos']);

        $facturas = leer($fileFacturas);
        $factura = [
            'id_factura' => 'SN-' . date('YmdHis'),
            'fecha'      => date('d-m-Y H:i:s'),
            'cliente'    => $cliente,
            'items'      => $items,
            'total'      => $total,
            'pagado'     => $pagado,
            'adeuda'     => $adeuda
        ];
        $facturas[] = $factura;
        guardar($fileFacturas, $facturas);
        responder(['status' => 'ok', 'factura' => $factura]);
        break;

    case 'obtener_facturas':
        $facturas = array_reverse(leer($fileFacturas));
        responder(['status' => 'ok', 'facturas' => $facturas]);
        break;

    default:
        responder(['status' => 'error', 'mensaje' => 'Acción no válida']);
}
