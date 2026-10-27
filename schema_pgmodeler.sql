-- Script SQL para generar el diagrama en pgModeler
-- Instrucciones para usar en pgModeler:
-- 1. Abre pgModeler.
-- 2. Ve a File -> Import -> SQL file... (o "Importar archivo SQL").
-- 3. Selecciona este archivo. 
-- 4. pgModeler interpretará este SQL y generará tu archivo visual .dbm con todas las tablas y relaciones.
-- 5. Guarda el modelo como tu_proyecto.dbm para seguir editándolo visualmente.

CREATE DATABASE inventario_tic;

\c inventario_tic

CREATE SCHEMA public;

-- Tabla Roles
CREATE TABLE public.roles (
    id UUID NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    CONSTRAINT pk_roles PRIMARY KEY (id)
);

-- Tabla Cargos
CREATE TABLE public.cargos (
    id UUID NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'ACTIVO',
    CONSTRAINT pk_cargos PRIMARY KEY (id)
);

-- Tabla Areas
CREATE TABLE public.areas (
    id UUID NOT NULL,
    code VARCHAR(10) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    CONSTRAINT pk_areas PRIMARY KEY (id),
    CONSTRAINT uq_areas_code UNIQUE (code)
);

-- Tabla Responsables
CREATE TABLE public.responsables (
    id UUID NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    role_id UUID,
    cargo_id UUID,
    area_id UUID,
    CONSTRAINT pk_responsables PRIMARY KEY (id),
    CONSTRAINT uq_responsables_email UNIQUE (email)
);

-- Tabla Ubicaciones (Locations)
CREATE TABLE public.locations (
    id UUID NOT NULL,
    code VARCHAR(50) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) NOT NULL DEFAULT 'OFICINA',
    ciudad VARCHAR(100),
    responsableId VARCHAR(255),
    direccion VARCHAR(255),
    estado VARCHAR(50) NOT NULL,
    CONSTRAINT pk_locations PRIMARY KEY (id)
);

-- Tabla intermedia Responsables <-> Ubicaciones
CREATE TABLE public.responsible_locations (
    responsible_id UUID NOT NULL,
    location_id UUID NOT NULL,
    CONSTRAINT pk_responsible_locations PRIMARY KEY (responsible_id, location_id)
);

-- Tabla intermedia Ubicaciones <-> Areas (location_areas)
CREATE TABLE public.location_areas (
    location_id UUID NOT NULL,
    area_id UUID NOT NULL,
    CONSTRAINT pk_location_areas PRIMARY KEY (location_id, area_id)
);

-- Tabla Tipos de Activos
CREATE TABLE public.tipo_activos (
    id UUID NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'ACTIVO',
    CONSTRAINT pk_tipo_activos PRIMARY KEY (id)
);

-- Tabla Activos
CREATE TABLE public.activos (
    id UUID NOT NULL,
    placa VARCHAR(100) NOT NULL,
    tipo VARCHAR(100),
    tipo_activo_id UUID,
    marca VARCHAR(100) NOT NULL,
    modelo VARCHAR(100) NOT NULL,
    serial VARCHAR(100) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    factura_url VARCHAR(255),
    precio_compra DECIMAL(12, 2),
    fecha_ingreso TIMESTAMP NOT NULL,
    location_id UUID,
    responsible_id UUID,
    area_id UUID,
    CONSTRAINT pk_activos PRIMARY KEY (id),
    CONSTRAINT uq_activos_placa UNIQUE (placa),
    CONSTRAINT uq_activos_serial UNIQUE (serial)
);

-- Tabla Historial de Documentos y Precio de Activos (Auditoría)
CREATE TABLE public.activo_document_history (
    id UUID NOT NULL,
    activo_id UUID NOT NULL,
    previous_factura_url VARCHAR(255),
    new_factura_url VARCHAR(255),
    previous_precio_compra DECIMAL(12, 2),
    new_precio_compra DECIMAL(12, 2),
    changed_by_user VARCHAR(255),
    justification TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_activo_document_history PRIMARY KEY (id)
);

-- Tabla SIM Cards
CREATE TABLE public.sim_cards (
    id UUID NOT NULL,
    iccid VARCHAR(100) NOT NULL,
    numero VARCHAR(50) NOT NULL,
    operador VARCHAR(100) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    activoId UUID,
    location_id UUID,
    CONSTRAINT pk_sim_cards PRIMARY KEY (id)
);

-- Tabla Movimientos (Movements)
CREATE TABLE public.movements (
    id UUID NOT NULL,
    parent_movement_id UUID,
    responsible_id UUID NOT NULL,
    receiver_id UUID,
    magic_link_token VARCHAR(255),
    physical_receiver_name VARCHAR(255),
    type VARCHAR(100) NOT NULL,
    origin_location_id UUID NOT NULL,
    destination_location_id UUID NOT NULL,
    destination_area_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    evidence_url VARCHAR(255),
    document_url VARCHAR(255),
    received_evidence_url VARCHAR(255),
    notification_uuid VARCHAR(255),
    rejection_reason TEXT,
    rejected_at TIMESTAMP,
    cancellation_reason TEXT,
    cancelled_by VARCHAR(255),
    cancelled_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    shipped_at TIMESTAMP,
    received_at TIMESTAMP,
    CONSTRAINT pk_movements PRIMARY KEY (id)
);

-- Tabla intermedia Movimientos <-> Activos
CREATE TABLE public.movement_activos (
    movement_id UUID NOT NULL,
    activo_id UUID NOT NULL,
    CONSTRAINT pk_movement_activos PRIMARY KEY (movement_id, activo_id)
);

-- Tabla intermedia Movimientos <-> SIM Cards
CREATE TABLE public.movement_sim_cards (
    movement_id UUID NOT NULL,
    sim_card_id UUID NOT NULL,
    CONSTRAINT pk_movement_sim_cards PRIMARY KEY (movement_id, sim_card_id)
);

-- Tabla Reportes de Mantenimiento (Maintenance Reports)
CREATE TABLE public.maintenance_reports (
    id UUID NOT NULL,
    activo_id UUID NOT NULL,
    modalidad VARCHAR(50) NOT NULL,
    tipo_mantenimiento VARCHAR(50) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    diagnostico TEXT,
    acciones_realizadas TEXT,
    repuestos_usados TEXT,
    costo_estimado DECIMAL(12, 2),
    costo_final DECIMAL(12, 2),
    cubierto_por_garantia BOOLEAN NOT NULL DEFAULT false,
    tecnico_responsable VARCHAR(255),
    escala_a_proveedor BOOLEAN NOT NULL DEFAULT false,
    motivo_escalacion TEXT,
    fecha_escalacion TIMESTAMP,
    proveedor_servicio VARCHAR(255),
    referencia_orden_servicio VARCHAR(255),
    soporte_proveedor_url VARCHAR(255),
    soporte_autorizacion_url VARCHAR(255),
    resultado_final VARCHAR(50),
    movimiento_origen_id UUID,
    fecha_apertura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_inicio_interno TIMESTAMP,
    fecha_diagnostico TIMESTAMP,
    fecha_envio_proveedor TIMESTAMP,
    fecha_retorno_proveedor TIMESTAMP,
    fecha_cierre TIMESTAMP,
    CONSTRAINT pk_maintenance_reports PRIMARY KEY (id)
);

-- Tabla Receptores de Notificaciones
CREATE TABLE public.notification_recipients (
    id UUID NOT NULL,
    email VARCHAR(255) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    area VARCHAR(255),
    tipo_copia VARCHAR(10) NOT NULL DEFAULT 'CC',
    is_active BOOLEAN NOT NULL DEFAULT true,
    eventos TEXT[] NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_notification_recipients PRIMARY KEY (id)
);

-- =========================================================================
-- LLAVES FORÁNEAS (RELACIONES)
-- =========================================================================

-- Relación Responsable -> Role
ALTER TABLE public.responsables
    ADD CONSTRAINT fk_responsables_role
    FOREIGN KEY (role_id)
    REFERENCES public.roles (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación Responsable -> Cargo
ALTER TABLE public.responsables
    ADD CONSTRAINT fk_responsables_cargo
    FOREIGN KEY (cargo_id)
    REFERENCES public.cargos (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación Responsable -> Area
ALTER TABLE public.responsables
    ADD CONSTRAINT fk_responsables_area
    FOREIGN KEY (area_id)
    REFERENCES public.areas (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación intermedia Responsables <-> Ubicaciones
ALTER TABLE public.responsible_locations
    ADD CONSTRAINT fk_responsible_locations_res
    FOREIGN KEY (responsible_id)
    REFERENCES public.responsables (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.responsible_locations
    ADD CONSTRAINT fk_responsible_locations_loc
    FOREIGN KEY (location_id)
    REFERENCES public.locations (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Relación intermedia Ubicaciones <-> Areas
ALTER TABLE public.location_areas
    ADD CONSTRAINT fk_location_areas_loc
    FOREIGN KEY (location_id)
    REFERENCES public.locations (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.location_areas
    ADD CONSTRAINT fk_location_areas_area
    FOREIGN KEY (area_id)
    REFERENCES public.areas (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Relación Activo -> TipoActivo
ALTER TABLE public.activos 
    ADD CONSTRAINT fk_activos_tipo_activo 
    FOREIGN KEY (tipo_activo_id) 
    REFERENCES public.tipo_activos (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación Activo -> Location
ALTER TABLE public.activos 
    ADD CONSTRAINT fk_activos_location 
    FOREIGN KEY (location_id) 
    REFERENCES public.locations (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación Activo -> Responsable
ALTER TABLE public.activos 
    ADD CONSTRAINT fk_activos_responsible 
    FOREIGN KEY (responsible_id) 
    REFERENCES public.responsables (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación Activo -> Area
ALTER TABLE public.activos 
    ADD CONSTRAINT fk_activos_area 
    FOREIGN KEY (area_id) 
    REFERENCES public.areas (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación ActivoDocumentHistory -> Activo
ALTER TABLE public.activo_document_history
    ADD CONSTRAINT fk_activo_document_history_activo
    FOREIGN KEY (activo_id)
    REFERENCES public.activos (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Relación SIM Card -> Activo
ALTER TABLE public.sim_cards 
    ADD CONSTRAINT fk_sim_cards_activo 
    FOREIGN KEY (activoId) 
    REFERENCES public.activos (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relación SIM Card -> Location
ALTER TABLE public.sim_cards 
    ADD CONSTRAINT fk_sim_cards_location 
    FOREIGN KEY (location_id) 
    REFERENCES public.locations (id) 
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relaciones de Movimientos
ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_parent
    FOREIGN KEY (parent_movement_id)
    REFERENCES public.movements (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_responsible
    FOREIGN KEY (responsible_id)
    REFERENCES public.responsables (id)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_receiver
    FOREIGN KEY (receiver_id)
    REFERENCES public.responsables (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_origin
    FOREIGN KEY (origin_location_id)
    REFERENCES public.locations (id)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_destination
    FOREIGN KEY (destination_location_id)
    REFERENCES public.locations (id)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public.movements
    ADD CONSTRAINT fk_movements_destination_area
    FOREIGN KEY (destination_area_id)
    REFERENCES public.areas (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Relaciones intermedias de Movimientos
ALTER TABLE public.movement_activos
    ADD CONSTRAINT fk_movement_activos_movement
    FOREIGN KEY (movement_id)
    REFERENCES public.movements (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.movement_activos
    ADD CONSTRAINT fk_movement_activos_activo
    FOREIGN KEY (activo_id)
    REFERENCES public.activos (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.movement_sim_cards
    ADD CONSTRAINT fk_movement_sim_cards_movement
    FOREIGN KEY (movement_id)
    REFERENCES public.movements (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.movement_sim_cards
    ADD CONSTRAINT fk_movement_sim_cards_sim
    FOREIGN KEY (sim_card_id)
    REFERENCES public.sim_cards (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Relaciones de Reportes de Mantenimiento
ALTER TABLE public.maintenance_reports
    ADD CONSTRAINT fk_maintenance_activo
    FOREIGN KEY (activo_id)
    REFERENCES public.activos (id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.maintenance_reports
    ADD CONSTRAINT fk_maintenance_movement
    FOREIGN KEY (movimiento_origen_id)
    REFERENCES public.movements (id)
    ON DELETE SET NULL ON UPDATE CASCADE;
