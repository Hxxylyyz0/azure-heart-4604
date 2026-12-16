// 风邮一号  ·  node studio/build.cjs --addon balloon --out dist/flight.html
// Start with the four colours and the position below. Distances are metres.
function createAddon({ THREE: T, scene, at }) {
  const coral = 0xe64730, gold = 0xffb633, marine = 0x09668b, linen = 0xfff2cb
  const envelope = new T.Group()
  envelope.name = '风邮一号'
  scene.add(envelope)
  const add = (geometry, material, y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    envelope.add(mesh)
    return mesh
  }

  // A curved profile sweeps around the vertical axis. Narrow ribs between
  // fabric panels and a small change of radius give a soft, stitched surface.
  const profile = new T.SplineCurve([
    [2.7,-18], [4.1,-15], [10.6,-8], [14.8,0], [14,7], [10,12], [4.6,14.6], [0,15]
  ].map(([radius, height]) => new T.Vector2(radius, height)))
  const positions = [], colors = [], indices = []
  const panels = 24, rows = 36, across = 5
  const thread = new T.Color()
  for (let panel = 0; panel < panels; panel++) {
    const stripe = [coral, coral, linen, gold, linen, marine][panel % 6]
    for (let row = 0; row < rows; row++) {
      const first = positions.length / 3
      const colour = row < 4 || row >= 33 ? marine :
        row === 4 || row === 29 ? gold :
        row === 5 || row === 28 ? linen : stripe
      for (const v of [row, row + 1]) {
        const { x: radius, y } = profile.getPoint(v / rows)
        for (let j = 0; j <= across; j++) {
          const u = j / across, a = 2 * Math.PI * (panel + u) / panels
          const bulge = Math.sin(u * Math.PI)
          const r = radius * (.986 + .014 * bulge)
          positions.push(Math.cos(a) * r, y, Math.sin(a) * r)
          thread.setHex(colour).multiplyScalar(.74 + .26 * bulge)
          colors.push(thread.r, thread.g, thread.b)
        }
      }
      for (let j = 0; j < across; j++) {
        const a = first + j, b = a + across + 1
        indices.push(a,b,a+1, b,b+1,a+1)
      }
    }
  }
  const skin = new T.BufferGeometry()
  skin.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  skin.setIndex(indices)
  skin.computeVertexNormals()
  const fabric = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  add(skin, fabric)
  const wicker = new T.MeshLambertMaterial({ color: 0xae6031 })
  const cord = new T.MeshLambertMaterial({ color: 0x49373a })
  const beacon = new T.MeshBasicMaterial({ color: 0xffad48 })
  add(new T.CylinderGeometry(2.2,1.8,2.4,12), wicker, -24.4)
  add(new T.CylinderGeometry(2.34,2.34,.34,12), cord, -23.25)
  add(new T.CylinderGeometry(2.76,2.6,.33,24), cord, -17.98)
  add(new T.SphereGeometry(.58,12,8), beacon, -21)
  const ropes = []
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6
    for (const [r,y] of [[2.1,-23.25],[2.67,-18]]) ropes.push(Math.cos(a)*r, y, Math.sin(a)*r)
  }
  const rigging = new T.BufferGeometry()
  rigging.setAttribute('position', new T.Float32BufferAttribute(ropes,3))
  envelope.add(new T.LineSegments(rigging, new T.LineBasicMaterial({ color: 0x533633 })))

  // Use the simulation clock. Repainting a paused frame, recording a shot
  // and revisiting the same time all return the same pose.
  return function update({ time, hour }) {
    const arc = -402 + 66 * Math.sin(time * .019)
    const offset = -82 + 19 * Math.cos(time * .026)
    const altitude = 123 + 10 * Math.sin(time * .054)
    envelope.position.copy(at(arc, offset, altitude))
    envelope.rotation.y = time * .033
    envelope.rotation.z = .038 * Math.sin(time * .37)
    const night = Math.max(0, Math.cos(hour * Math.PI / 12))
    fabric.emissive.setHex(0xff6222).multiplyScalar(.023 + night * (.22 + .06 * Math.cos(time * 2.1)))
    beacon.color.setHex(0xffae50).multiplyScalar(1 + 3 * night)
  }
}
