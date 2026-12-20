import { useState, useRef, useEffect } from 'react'
import * as THREE from 'three'

export default function KeychainScene() {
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

        const sizeToHole = 100;

        // construct card for occlusion
        const shape = new THREE.Shape();
        const width = sizeToHole * 2, height = sizeToHole;
        shape.moveTo(-width / 2, -height / 2);
        shape.lineTo(width / 2, -height / 2);
        shape.lineTo(width / 2, height / 2);
        shape.lineTo(-width / 2, height / 2);
        shape.closePath();

        const hole = new THREE.Path();
        hole.absarc(0, 0, sizeToHole / 4, 0, Math.PI * 2, false);

        shape.holes.push(hole);

        const cardGeometry = new THREE.ShapeGeometry(shape);
        const cardMaterial = new THREE.MeshBasicMaterial( { colorWrite: false } );
        const card = new THREE.Mesh( cardGeometry, cardMaterial );


        // construct base ring
        const geometry = new THREE.TorusGeometry( 25, 5, 16, 50 );
        const material = new THREE.MeshBasicMaterial( { color: 0x00ff00 } );
        const ring = new THREE.Mesh( geometry, material );
        
        ring.rotation.y = Math.PI / 4;
        ring.position.y = -40;

        const keychain = new THREE.Group();
        keychain.add(card, ring);
        scene.add(keychain);

        renderer.render(scene, camera);
        
        return () => {
            renderer.domElement.remove();
            renderer.dispose();
        };
    }, [])

    return (
        <div ref={reference} className="scene"></div>
    )
}