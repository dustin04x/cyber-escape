declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        group: any;
        mesh: any;
        ambientLight: any;
        directionalLight: any;
        spotLight: any;
        pointLight: any;
        hemisphereLight: any;
        rectAreaLight: any;
        perspectiveCamera: any;
        orthographicCamera: any;
        boxGeometry: any;
        planeGeometry: any;
        sphereGeometry: any;
        cylinderGeometry: any;
        boxBufferGeometry: any;
        planeBufferGeometry: any;
        meshStandardMaterial: any;
        meshPhongMaterial: any;
        meshBasicMaterial: any;
        shaderMaterial: any;
        sprite: any;
        fog: any;
        fogExp2: any;
      }
    }
  }
}
export {};
