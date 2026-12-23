import { use, useState, useRef, useEffect } from 'react'
import * as THREE from 'three'

import { rapierReady } from './physics';
import { CARD_WIDTH, CARD_HEIGHT, HOLE_RADIUS, HOLE_X, HOLE_Y } from './cardSettings'
import { RING_RADIUS, RING_TUBE } from './ringSettings';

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

        const sizeToHole = CARD_HEIGHT;

        // construct card for occlusion
        const shape = new THREE.Shape();
        const width = sizeToHole * 2, height = sizeToHole;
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
        ring.position.y = -(RING_RADIUS - RING_TUBE);

        // create pivot for top of ring / bottom of hole
        const pivot = new THREE.Group();
        pivot.add(ring)

        pivot.position.x = HOLE_X;
        pivot.position.y = HOLE_Y - HOLE_RADIUS;

        //TEMP *DELETE LATER* pivot reference
        const pivotDot = new THREE.Mesh(
        new THREE.SphereGeometry(3),
        new THREE.MeshBasicMaterial({ color: 0x0000ff, depthTest: false }));
        pivot.add(pivotDot);

        //draw order
        card.renderOrder = 1;
        ring.renderOrder = 2;

        //group everything for ease of modification
        const keychain = new THREE.Group();
        keychain.add(card, pivot);
        scene.add(keychain);

        
        //setup before animation
        const length = 2 * (RING_RADIUS - RING_TUBE);

        const startAngle = 0.5; // radians
        const point = new THREE.Vector2(Math.sin(startAngle) * length, -Math.cos(startAngle) * length);
        const previous = new THREE.Vector2(Math.sin(startAngle) * length, -Math.cos(startAngle) * length);

        const gravity = new THREE.Vector2(0, -0.5);


        //vars for fixed time step at 60 fps
        let lastTime = null;
        const STEP = 1000 / 60;
        let accumulator = 0;

        //sleep calculations for when ring is still
        let asleep = false;
        let stillSteps = 0;

        //ring swing 
        function step() {
            const velocity = point.clone().sub(previous);
            velocity.multiplyScalar(1.005);
            previous.copy(point);
            point.add(velocity).add(gravity);
            point.setLength(length);
            pivot.rotation.z = Math.atan2(point.x, -point.y);

            if (velocity.length() < 0.01) {
                stillSteps += 1;
            } else {
                stillSteps = 0;
            }

            if (stillSteps >= 30) {
                asleep = true;
            }
        }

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

            // ring.rotation.y += 0.01;
            // pivot.rotation.z = 0.5;
            renderer.render(scene, camera);
        }

        renderer.setAnimationLoop(animate);
        
        return () => {
            renderer.setAnimationLoop(null);
            renderer.domElement.remove();
            renderer.dispose();
        }
    }, [])

    return (
        <div ref={reference} className="scene"></div>
    )
}