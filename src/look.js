// Cartoon rim light for every lit material, patched into three's built-in shaders before anything compiles.
// When the sun is behind something (the camera usually looks toward it), its edges catch a bright warm rim, as
// backlit leaves, fur and grass do; facing the sun the rim fades to a thin soft edge. Up-facing ground gets none,
// so fields and roads don't glow at grazing angles. A faint sky-coloured edge on the shaded side keeps shapes
// apart from the background even in shadow. Uses the scene's own sun and sky lights, so moods and areas tint it.
import * as THREE from 'three';

const RIM = k => /* glsl */`
	#if NUM_DIR_LIGHTS > 0
	{
		// (the rim comes from a lower angle than the light itself, nearer the sun you see in the sky)
		vec3 rimUpV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
		vec3 rimL = normalize( directionalLights[ 0 ].direction - rimUpV * dot( directionalLights[ 0 ].direction, rimUpV ) * 0.65 );
		float rimF = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
		float rimUp = dot( geometryNormal, rimUpV );
		// (a wide, soft band: a narrow one shows as a thin bright line round edge-on faces)
		float rimMask = smoothstep( 0.3, 0.95, rimF ) * ( 1.0 - smoothstep( 0.42, 0.88, rimUp ) );
		float rimBack = saturate( dot( - geometryViewDir, rimL ) );
		float rimSide = saturate( dot( geometryNormal, rimL ) + 0.6 );
		reflectedLight.directDiffuse += directionalLights[ 0 ].color * mix( diffuseColor.rgb, vec3( 1.0 ), 0.4 ) * rimMask * rimSide * ( 0.1 + 0.9 * rimBack * rimBack ) * ${k};
	}
	#endif
	#if NUM_HEMI_LIGHTS > 0
		reflectedLight.indirectDiffuse += hemisphereLights[ 0 ].skyColor * diffuseColor.rgb * pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 ) * 0.35;
	#endif
`;
const patch = (lib, k) => {
	const sh = THREE.ShaderLib[ lib ];
	if ( ! sh || sh.fragmentShader.includes( 'rimMask' ) ) return;
	sh.fragmentShader = sh.fragmentShader.replace( '#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + RIM( k ) );
};
patch( 'toon', '0.45' );
patch( 'standard', '0.5' );
patch( 'physical', '0.5' );

// Which things get an outline in the outline pass (post.js) is told by the alpha they leave in the scene picture:
// 1 outlined (most things), 0 never (grass, flowers, falling leaves, coins and other pickups), 0.5 a faint line at
// any distance (clouds). Opaque materials otherwise always write 1.
export const NO_LINE = '\ngl_FragColor.a = 0.0; // (no outline here)';
export function noLine(mat) {
	const prev = mat.onBeforeCompile;
	mat.onBeforeCompile = (sh, r) => {
		if (prev) prev.call(mat, sh, r);
		sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>' + NO_LINE);
	};
	const key = mat.customProgramCacheKey.bind(mat);
	mat.customProgramCacheKey = () => key() + '|noline';
	return mat;
}
