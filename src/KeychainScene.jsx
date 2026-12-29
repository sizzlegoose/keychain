import { use, useRef, useEffect } from 'react'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat';

import { rapierReady } from './physics';
import { CARD_WIDTH, CARD_HEIGHT, HOLE_RADIUS, HOLE_X, HOLE_Y } from './cardSettings'
import { RING_RADIUS, RING_TUBE } from './ringSettings';
import { PX_PER_UNIT } from './physicsSettings';

export default function KeychainScene() {
    use(rapierReady);

    const reference = useRef(null);

    useEffect(() => {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );

        //distance the camera to make 1 unit equal 1 pixel
        const fov = THREE.MathUtils.degToRad(camera.fov);
        camera.position.z = window.innerHeight / 2 / Math.tan(fov / 2);

        const renderer = new THREE.WebGLRenderer({ alpha: true })
        renderer.setSize( window.innerWidth, window.innerHeight );
        reference.current.appendChild( renderer.domElement );

        const STEP = 1000 / 60;
        //rapier world setup
        const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
        world.timestep = STEP / 1000;
        world.lengthUnit = 0.1;

        const anchorY = (HOLE_Y - HOLE_RADIUS) / PX_PER_UNIT;
        const anchorDesc = RAPIER.RigidBodyDesc.kinematicPositionBased()
            .setTranslation(HOLE_X / PX_PER_UNIT, anchorY, 0);
        const anchor = world.createRigidBody(anchorDesc);

        const ringInner = (RING_RADIUS - RING_TUBE) / PX_PER_UNIT;
        const ringDesc = RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(HOLE_X / PX_PER_UNIT, anchorY - ringInner, 0)
            .setAdditionalMassProperties(
            1,
            { x: 0, y: 0, z: 0 },
            { x: 0.03, y: 0.03, z: 0.06 },
            { x: 0, y: 0, z: 0, w: 1 }
            )
            .setLinearDamping(0.1)
            .setAngularDamping(0.5);
        const ringBody = world.createRigidBody(ringDesc);
        
        const jointData = RAPIER.JointData.revolute(
            { x: 0, y: 0, z: 0 },
            { x: 0, y: ringInner, z: 0 },
            { x: 0, y: 0, z: 1 }
        );
        const joint = world.createImpulseJoint(jointData, anchor, ringBody, true);



        // construct card for occlusion
        const shape = new THREE.Shape();
        const width = CARD_WIDTH, height = CARD_HEIGHT;
        shape.moveTo(-width / 2, -height / 2);
        shape.lineTo(width / 2, -height / 2);
        shape.lineTo(width / 2, height / 2);
        shape.lineTo(-width / 2, height / 2);
        shape.closePath();

        const hole = new THREE.Path();
        hole.absarc(HOLE_X, HOLE_Y, HOLE_RADIUS, 0, Math.PI * 2, false);
        shape.holes.push(hole);
        

        const cardGeometry = new THREE.ShapeGeometry(shape);
        const cardMaterial = new THREE.MeshBasicMaterial( { colorWrite: false } );
        const card = new THREE.Mesh( cardGeometry, cardMaterial );


        // construct base ring
        const geometry = new THREE.TorusGeometry( RING_RADIUS, RING_TUBE, 16, 50 );
        const material = new THREE.MeshBasicMaterial( { color: 0x00ff00 } );
        const ring = new THREE.Mesh( geometry, material );

        ring.rotation.y = Math.PI / 4;

        //draw order
        card.renderOrder = 1;
        ring.renderOrder = 2;

        //group everything for ease of modification
        const ringGroup = new THREE.Group();
        ringGroup.add(ring)


        const keychain = new THREE.Group();
        keychain.add(card, ringGroup);
        scene.add(keychain);

        
        //vars for fixed time step at 60 fps
        let lastTime = null;
        
        let accumulator = 0;

        //sleep calculations for when ring is still
        let asleep = false;

        function syncRing() {
            const p = ringBody.translation();
            ringGroup.position.set(p.x * PX_PER_UNIT, p.y * PX_PER_UNIT, p.z * PX_PER_UNIT);

            const r = ringBody.rotation()
            ringGroup.quaternion.set(r.x, r.y, r.z, r.w);
        }

        //ring swing 
        function step() {
            world.step();
            syncRing();
            asleep = ringBody.isSleeping();
        }

        //apply one worldstep and nudge it and sync first frame
        syncRing();
        world.step();
        ringBody.applyImpulse({ x: 0.5, y: 0, z: 0 }, true);

        function animate(time) {
            if (lastTime === null) {
                lastTime = time;
            }

            const elapsed = time - lastTime;
            lastTime = time;

            //end the function early so step() and render does not run
            if (asleep) {
                accumulator = 0;
                return;
            }

            accumulator += elapsed;

            while (accumulator >= STEP) {
                step();
                accumulator -= STEP;
            }

            renderer.render(scene, camera);
        }

        renderer.setAnimationLoop(animate);
        
        return () => {
            renderer.setAnimationLoop(null);
            world.free();
            renderer.domElement.remove();
            renderer.dispose();
        }
    }, [])

    return (
        <div ref={reference} className="scene"></div>
    )
}