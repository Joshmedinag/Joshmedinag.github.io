# R2-D2 en el cañón

Joshua Medina · Iluminación, desarrollo de materiales y composición
Estudio personal · 1920 × 816 · 24 fps · 4 segundos · Sin audio

El giro de la cabeza dura apenas unos segundos. Quería que la mirada siguiera el indicador rojo durante el giro y que el cañón se sintiera inmóvil. Durante las pruebas revisé una y otra vez el borde del proyector contra la roca y la franja de luz bajo los pies.

## El rebote cálido de la arena

Con el material neutro revisé cómo la luz describía el volumen cilíndrico y dónde se apoyaban los pies. En la secuencia de iluminación, fíjate en los cables inferiores cuando añado el cielo a la luz principal. Incorporé un relleno cálido para simular el rebote de la arena y un contraluz independiente para separar los hombros y la cúpula del cañón.

Las cuatro vistas de iluminación se acumulan con la misma exposición. Aislé la respuesta especular para estudiar el reflejo en el aluminio. El siguiente paso muestra el render completo de RenderMan antes de la composición en Nuke.

## Desgaste ligado a la superficie

Desarrollé controles en OSL para el polvo de la parte inferior, la suciedad en las juntas y el desgaste en los bordes de la pintura. Dejé zonas de esmalte limpio para que los paneles blancos siguieran distinguiéndose en el plano general. En la cúpula varié la rugosidad para que el reflejo fino del horizonte se abriera en las zonas de aluminio cepillado. Las marcas de desgaste acompañan el giro de la cabeza.

## El borde de la lente roja

En Nuke combiné la emisión y la máscara del indicador para colocar un halo tenue justo fuera de la lente. Trabajé el núcleo rojo por separado de la difusión de las altas luces del metal. Así pude suavizar el reflejo más intenso sin perder el contorno del vidrio. También reduje ligeramente la saturación del cañón y del suelo, conservando el azul de los paneles.

## Un fondo estable durante el giro

Pequeñas variaciones en el polvo daban la sensación de que todo el fondo se desplazaba. Fijé el cañón y el polvo en una placa y actualicé la zona en movimiento a resolución nativa. Tuve en cuenta tanto la silueta inicial como la del fotograma en curso para que la roca reapareciera limpia al desplazarse el proyector.

Con Python comparé los 96 fotogramas originales de la v060 con el 001. Fuera de la silueta móvil y de un margen de cinco píxeles, coincidieron exactamente al menos 1 519 107 píxeles por fotograma en las secuencias PNG y EXR. También revisé el giro a velocidad normal y a un cuarto de velocidad. El canal rojo de la lente conservó margen antes del recorte.

## Cómo leer los grupos de luz

Para el desglose separé el relleno cálido del grupo del sol en una copia de la escena de Katana. Sumé las contribuciones en lineal y contrasté cada suma con los EXR individuales antes de aplicar la misma transformación de visualización. La luz roja queda fuera de esos cuatro grupos. La lente completa reaparece en el render de producción.

El cambio del relleno se ve mejor en los tobillos. En el fotograma 042, al activarlo, el valor RGB medio subió 4,2 niveles en el recorte de los pies y 0,1 en la zona de la cúpula. Al sumar el contraluz, la zona de la cúpula subió 6,8 niveles. Medí esas diferencias en las vistas sRGB de 8 bits para cuantificar el cambio en pantalla.

## Mi contribución

Integré el modelo y el terreno suministrados, desarrollé los materiales y el desgaste, trabajé la iluminación y el render en Katana y RenderMan, y terminé la composición en Nuke Non-commercial. Con Python automaticé la preparación del render, el ensamblaje de pases y la verificación de fotogramas.

[Créditos y herramientas de producción](credits.txt)
